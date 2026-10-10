import { cleanEnvValue } from './env-value';

/**
 * Supabase URL and anon key, read on the server only.
 *
 * Client code must never import this module: the browser talks to this app's
 * /api/auth/* routes, never to Supabase, so neither value belongs in the client
 * bundle (CI fails the build if `supabase.co` shows up in .next/static). The
 * names keep their NEXT_PUBLIC_ prefix only so existing GitHub variables keep
 * working; Next inlines them into the server bundle, which is not public.
 */
export function supabaseConfig(): { url: string; anonKey: string } {
  return {
    url: cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL),
    anonKey: cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  };
}

/**
 * Every read goes through cleanEnvValue: this project has already been bitten by
 * a UTF-8 BOM in NEXT_PUBLIC_SUPABASE_URL and by an EMAIL_FROM wrapped in literal
 * double quotes (Resend answers 422 "Invalid `from` field" for that). Local
 * dotenv strips quotes, hosting dashboards do not, so the difference only shows
 * up in production.
 *
 * NEXT_PUBLIC_* values are read with static `process.env.NAME` expressions so
 * Next inlines them at build time. A dynamic `process.env[name]` is not inlined,
 * which on Cloudflare Workers means the value only exists if it is *also*
 * configured as a runtime Worker variable.
 */
function required(name: string, raw: string | undefined = process.env[name]): string {
  const v = cleanEnvValue(raw);
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

function optional(name: string, fallback = ''): string {
  const v = cleanEnvValue(process.env[name]);
  if (!v) return fallback;
  return v;
}

/** Supabase keys/URLs must be plain ASCII. A stray Unicode char (smart quote, or
 *  a UTF-8 BOM added by the hosting provider's env editor) breaks every fetch
 *  with a cryptic error, so invisible characters are stripped before validating. */
function ascii(name: string, value: string): string {
  const clean = value.replace(/[\uFEFF\u200B\u200C\u200D\u2060\u00A0]/g, '').trim();
  const badAt = [...clean].findIndex((ch) => ch.codePointAt(0)! > 0xff);
  if (badAt !== -1) {
    throw new Error(
      `${name} contains a non-ASCII character at position ${badAt} (U+${clean
        .codePointAt(badAt)!
        .toString(16).toUpperCase()}). Re-paste it as plain text.`
    );
  }
  return clean;
}

export const env = {
  get supabaseUrl() {
    return ascii('NEXT_PUBLIC_SUPABASE_URL', required('NEXT_PUBLIC_SUPABASE_URL', supabaseConfig().url));
  },
  get supabaseAnonKey() {
    return ascii(
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      required('NEXT_PUBLIC_SUPABASE_ANON_KEY', supabaseConfig().anonKey)
    );
  },
  get serviceRoleKey() {
    return ascii('SUPABASE_SERVICE_ROLE_KEY', required('SUPABASE_SERVICE_ROLE_KEY'));
  },
  get resendApiKey() {
    return optional('RESEND_API_KEY');
  },
  /**
   * Every Resend key that should take part in the rotation. Accepts a
   * comma-separated RESEND_API_KEYS plus the single RESEND_API_KEY, de-duplicated.
   * Multiple keys mean multiple accounts/quotas, so one exhausted or suspended
   * key no longer stops sign-in codes.
   */
  get resendApiKeys(): string[] {
    const many = optional('RESEND_API_KEYS')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const single = optional('RESEND_API_KEY').trim();
    return [...new Set([...many, ...(single ? [single] : [])])];
  },
  /**
   * Optional per-key From addresses, positionally matched to RESEND_API_KEYS.
   * Needed because each Resend account verifies its own domain: key 1 may only
   * send as @webuildnow.in while key 2 may only send as @quilonix.in.
   */
  get resendFroms(): string[] {
    const list = optional('RESEND_FROMS')
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    if (list.length > 0) return list;
    const composed = this.emailFrom;
    return composed ? [composed] : [];
  },
  get brevoApiKey() {
    return optional('BREVO_API_KEY');
  },
  get brevoSenderEmail() {
    return optional('BREVO_SENDER_EMAIL', this.emailFrom);
  },
  /**
   * SMTP credentials (SMTP2GO). Ports: 2525 is the SMTP2GO default alternative,
   * 587/8025/80/25 also accept STARTTLS, 465/8465/443 are implicit TLS.
   */
  get smtp() {
    const portRaw = optional('SMTP_PORT', '2525');
    const port = Number.parseInt(portRaw, 10);
    return {
      host: optional('SMTP_HOST'),
      port: Number.isFinite(port) && port > 0 ? port : 2525,
      user: optional('SMTP_USER'),
      pass: optional('SMTP_PASSWORD') || optional('SMTP_PASS'),
      /** Overrides EMAIL_FROM for SMTP only, for when the verified domain differs. */
      from: optional('SMTP_FROM'),
    };
  },
  /**
   * Sender header. EMAIL_FROM wins; otherwise it is composed from
   * FROM_NAME + FROM_EMAIL, which is how the Resend dashboard hands them over.
   */
  get emailFrom() {
    const explicit = optional('EMAIL_FROM');
    if (explicit) return explicit;
    const address = optional('FROM_EMAIL');
    if (address) {
      const name = optional('FROM_NAME');
      return name ? `${name} <${address}>` : address;
    }
    return 'OSSC <onboarding@resend.dev>';
  },
  /**
   * Optional pin for the first channel to try: a kind (`resend`, `smtp`,
   * `brevo`) or an exact channel id (`resend#2`). Unset means pure round-robin.
   */
  get emailPrimary(): string | null {
    const raw = optional('PRIMARY_EMAIL_PROVIDER').trim().toLowerCase();
    return raw || null;
  },
  /** Turnstile secret for /api/auth/send-otp. Worker secret; required in production. */
  get turnstileSecret() {
    return optional('TURNSTILE_SECRET_KEY');
  },
  /** Encrypts the session cookies (src/lib/session-crypto.ts). Worker secret, 32+ chars. */
  get sessionSecret() {
    return optional('SESSION_SECRET');
  },
  /**
   * Google OAuth client used for direct sign-in (src/lib/google-oauth.ts). Must be
   * a client ID that the Supabase Google provider accepts. Unset means Google
   * sign-in falls back to Supabase's hosted flow.
   */
  get googleClientId() {
    return optional('GOOGLE_CLIENT_ID');
  },
  get googleClientSecret() {
    return optional('GOOGLE_CLIENT_SECRET');
  },
  /** Extra hostnames (comma-separated) registered as Google redirect URIs, besides NEXT_PUBLIC_APP_URL's. */
  get googleRedirectHosts() {
    return optional('GOOGLE_REDIRECT_HOSTS');
  },
  get appUrl() {
    return cleanEnvValue(process.env.NEXT_PUBLIC_APP_URL) || 'https://webuildnow.in';
  },
  get adminEmails(): string[] {
    const raw =
      optional('ADMIN_EMAILS') ||
      optional('ADMIN_EMAIL');
    return raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  },
};

export function getSiteUrl(requestOrigin?: string): string {
  if (requestOrigin) return requestOrigin;
  return env.appUrl;
}
