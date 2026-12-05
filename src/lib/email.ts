import { Resend } from 'resend';
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './env';
import { emailCodeBlock, emailLayout, emailMuted, emailParagraph } from './email-template';

interface SendEmailArgs {
  to: string | string[];
  subject: string;
  html: string;
}

export type ChannelKind = 'resend' | 'smtp' | 'brevo';

export interface Channel {
  /** Stable id used in logs and for pinning, e.g. `resend#2`. */
  id: string;
  kind: ChannelKind;
  send: (args: SendEmailArgs) => Promise<void>;
}

/**
 * A channel failure that says whether the provider may already have accepted the
 * message. Falling through to the next channel after an ambiguous failure (a
 * timeout or dropped connection after the request went out) mailed applicants
 * twice: the first provider delivered, reported an error, and Brevo sent again.
 */
export class ChannelError extends Error {
  constructor(
    message: string,
    readonly mayHaveDelivered: boolean
  ) {
    super(message);
    this.name = 'ChannelError';
  }
}

/** Unknown errors count as possibly delivered: a duplicate is worse than a retry by hand. */
export function mayHaveDelivered(err: unknown): boolean {
  return err instanceof ChannelError ? err.mayHaveDelivered : true;
}

/**
 * Resend SDK 4.x reports a network failure, and a 2xx it could not parse, as
 * `application_error`, so that name (and a 500) cannot prove the send failed.
 * Every other error name is a 4xx refusal made before anything was queued.
 */
export function resendErrorMayHaveDelivered(name: string | undefined): boolean {
  return !name || name === 'application_error' || name === 'internal_server_error';
}

/**
 * nodemailer codes raised before the message body was accepted: connection,
 * TLS, auth, envelope refusal, or the server answering DATA with an error.
 * ETIMEDOUT, ESOCKET, EPROTOCOL and ESTREAM can happen after the server took the
 * message, so they stay ambiguous.
 */
const SMTP_NOT_DELIVERED = new Set([
  'ECONNECTION',
  'EDNS',
  'ETLS',
  'EREQUIRETLS',
  'EAUTH',
  'ENOAUTH',
  'EOAUTH2',
  'ECONFIG',
  'EENVELOPE',
  'EMESSAGE',
]);

export function smtpErrorMayHaveDelivered(err: unknown): boolean {
  const code = (err as { code?: unknown })?.code;
  return !(typeof code === 'string' && SMTP_NOT_DELIVERED.has(code));
}

/** A Brevo 4xx is a refusal; a 5xx or a failed fetch leaves delivery unknown. */
export function brevoStatusMayHaveDelivered(status: number): boolean {
  return status >= 500;
}

interface SendResult {
  channel: string;
  attempts: Array<{ channel: string; error?: string }>;
}

function parseFrom(from: string): { name?: string; email: string } {
  const match = from.match(/^(.*)<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim() || undefined, email: match[2].trim() };
  }
  return { email: from.trim() };
}

/* ------------------------------------------------------------------ Resend */

/**
 * One channel per API key. Each key usually belongs to a different Resend
 * account with a different verified domain, so a per-key From can be supplied
 * through RESEND_FROMS (positional, falling back to EMAIL_FROM).
 */
function resendChannels(): Channel[] {
  const keys = env.resendApiKeys;
  const froms = env.resendFroms;
  return keys.map((key, index) => ({
    id: keys.length > 1 ? `resend#${index + 1}` : 'resend',
    kind: 'resend' as const,
    async send({ to, subject, html }: SendEmailArgs) {
      const from = froms[index] || env.emailFrom;
      const { error } = await new Resend(key).emails.send({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
      });
      if (error) {
        throw new ChannelError(
          `${error.name}: ${error.message}`,
          resendErrorMayHaveDelivered(error.name)
        );
      }
    },
  }));
}

/* -------------------------------------------------------------------- SMTP */

/**
 * SMTP transport, used for SMTP2GO (mail.smtp2go.com:2525, or 587/8025/80 with
 * STARTTLS, 465/8465/443 with implicit TLS).
 *
 * A fresh, unpooled transport per send. On Cloudflare Workers a TCP socket
 * cannot be created in global scope or reused across requests, so the old
 * module-level pooled transporter would break on the second request. Port 25 is
 * blocked outright on Workers.
 */
function smtpTransport(): Transporter {
  const { host, port, user, pass } = env.smtp;
  if (!host || !user || !pass) {
    throw new Error('SMTP_HOST / SMTP_USER / SMTP_PASSWORD not configured');
  }
  const implicitTls = port === 465 || port === 8465 || port === 443;
  return nodemailer.createTransport({
    host,
    port,
    secure: implicitTls,
    requireTLS: !implicitTls,
    auth: { user, pass },
    pool: false,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

function smtpChannel(): Channel[] {
  const { host, user, pass } = env.smtp;
  if (!host || !user || !pass) return [];
  return [
    {
      id: 'smtp',
      kind: 'smtp',
      async send({ to, subject, html }: SendEmailArgs) {
        const transport = smtpTransport();
        let info;
        try {
          info = await transport.sendMail({
            from: env.smtp.from || env.emailFrom,
            to: Array.isArray(to) ? to.join(', ') : to,
            subject,
            html,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new ChannelError(message, smtpErrorMayHaveDelivered(err));
        } finally {
          // A failing close after a delivered message must not read as a failed send.
          try {
            transport.close();
          } catch (closeErr) {
            console.error('SMTP close failed after send:', closeErr);
          }
        }
        if (info.rejected && info.rejected.length > 0) {
          throw new ChannelError(`SMTP rejected ${info.rejected.length} recipient(s)`, false);
        }
      },
    },
  ];
}

/** Authenticates against the SMTP server without sending anything. */
export async function verifySmtp(): Promise<true> {
  const transport = smtpTransport();
  try {
    await transport.verify();
  } finally {
    transport.close();
  }
  return true;
}

/* ------------------------------------------------------------------- Brevo */

function brevoChannel(): Channel[] {
  const apiKey = env.brevoApiKey;
  if (!apiKey) return [];
  return [
    {
      id: 'brevo',
      kind: 'brevo',
      async send({ to, subject, html }: SendEmailArgs) {
        const recipients = (Array.isArray(to) ? to : [to]).map((email) => ({ email }));
        const senderEmail = env.brevoSenderEmail;
        const from = senderEmail.includes('@') ? parseFrom(senderEmail) : parseFrom(env.emailFrom);

        let res: Response;
        try {
          res = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
            body: JSON.stringify({ sender: from, to: recipients, subject, htmlContent: html }),
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new ChannelError(`Brevo request failed: ${message}`, true);
        }

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          throw new ChannelError(
            `Brevo send failed (${res.status}): ${text.slice(0, 300)}`,
            brevoStatusMayHaveDelivered(res.status)
          );
        }
      },
    },
  ];
}

/* ---------------------------------------------------------------- Dispatch */

export function emailChannels(): Channel[] {
  return [...resendChannels(), ...smtpChannel(), ...brevoChannel()];
}

// Module-level cursor: spreads sends across channels instead of hammering one
// until it fails. Per-instance on serverless, which is fine -- the goal is load
// spreading and resilience, not exact fairness.
let cursor = 0;

/**
 * Channels in the order to try for this send: a round-robin rotation over
 * everything configured, with PRIMARY_EMAIL_PROVIDER (a kind, or an exact channel
 * id) pinned to the front when it exists.
 */
export function channelOrder(channels = emailChannels(), preferred = env.emailPrimary): Channel[] {
  if (channels.length === 0) return [];
  const start = cursor++ % channels.length;
  const rotated = [...channels.slice(start), ...channels.slice(0, start)];
  if (!preferred) return rotated;
  const pinned = rotated.filter((c) => c.id === preferred || c.kind === preferred);
  if (pinned.length === 0) return rotated;
  return [...pinned, ...rotated.filter((c) => !pinned.includes(c))];
}

export async function sendEmail(
  { to, subject, html }: SendEmailArgs,
  order: Channel[] = channelOrder()
): Promise<SendResult> {
  if (order.length === 0) {
    throw new Error(
      'No email provider is configured. Set RESEND_API_KEY(S), SMTP_* (SMTP2GO) or BREVO_API_KEY.'
    );
  }

  const attempts: SendResult['attempts'] = [];
  let lastError: unknown = null;

  for (const channel of order) {
    try {
      await channel.send({ to, subject, html });
      attempts.push({ channel: channel.id });
      return { channel: channel.id, attempts };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      attempts.push({ channel: channel.id, error: message });
      logActionableHint(channel.kind, err);
      if (mayHaveDelivered(err)) {
        // Stop here: the next channel would send a second copy if this one delivered.
        console.error(
          `Email via ${channel.id} failed ambiguously; not trying other channels to avoid a duplicate:`,
          message
        );
        throw new Error(
          `Delivery via ${channel.id} is uncertain (${message}). Not retried on other ` +
            'channels to avoid a duplicate; check the inbox or the provider log before resending.'
        );
      }
      console.error(`Email via ${channel.id} failed, trying next channel:`, message);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`All email channels failed: ${order.map((c) => c.id).join(', ')}`);
}

function logActionableHint(kind: ChannelKind, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (kind === 'resend' && /testing emails|verify a domain|not verified/i.test(msg)) {
    console.error(
      'HINT: this Resend key can only mail its own account owner until a domain is verified. ' +
        'Verify the domain at resend.com/domains, then make sure the matching entry in RESEND_FROMS ' +
        '(or EMAIL_FROM) uses that domain.'
    );
  }
  if (kind === 'resend' && /API key is invalid|unauthorized|401/i.test(msg)) {
    console.error('HINT: a Resend key in RESEND_API_KEYS is invalid or revoked. Rotate it and update the env var.');
  }
  if (kind === 'brevo' && /authorised_ips|IP address|unrecognised IP/i.test(msg)) {
    console.error(
      'HINT: Brevo rejected this server IP, which is expected on serverless where the egress IP ' +
        'changes. Authorize the range at app.brevo.com/security/authorised_ips, disable IP ' +
        'restriction for the key, or rely on the other channels.'
    );
  }
  if (kind === 'smtp' && /sender domain not verified|550/i.test(msg)) {
    console.error(
      'HINT: SMTP2GO accepted the login but refuses the From domain. Add it under ' +
        'Sending > Verified Senders in SMTP2GO and publish the CNAME/DKIM records it gives you, ' +
        'or point SMTP_FROM at an address on a domain that is already verified there.'
    );
  }
  if (kind === 'smtp' && /invalid login|535|534|authentication/i.test(msg)) {
    console.error('HINT: SMTP_USER / SMTP_PASSWORD rejected by the SMTP server. Re-check the SMTP2GO user.');
  }
  if (kind === 'smtp' && /timeout|ETIMEDOUT|ECONNREFUSED|port 25|prohibited/i.test(msg)) {
    console.error(
      'HINT: SMTP connection blocked. Try SMTP_PORT=2525 (SMTP2GO alternative) or 587. Port 25 ' +
        'is always blocked on Cloudflare Workers.'
    );
  }
}

export function otpEmailHtml(code: string): string {
  return emailLayout({
    title: 'Your sign-in code',
    preheader: `${code} is your OSSC sign-in code. Valid for 10 minutes.`,
    bodyHtml: [
      emailParagraph('Enter this one-time passcode to finish signing in:'),
      emailCodeBlock(code),
      emailMuted('Valid for 10 minutes. It can only be used once.'),
    ].join(''),
    note: 'If you did not request this code, ignore this email. Never share it with anyone, including club organisers.',
  });
}
