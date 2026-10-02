#!/usr/bin/env node
/**
 * Cloudflare zone security as code: the WAF managed ruleset, the edge rate
 * limit and the custom rules (including the "Verifying you are human"
 * challenge) for every zone that serves this app.
 *
 * Each phase entrypoint is replaced wholesale with what is defined here, so
 * this file is the source of truth. A rule added only in the dashboard is
 * removed on the next run.
 *
 *   node scripts/cloudflare-zone-rules.mjs            # dry run: print the plan
 *   node scripts/cloudflare-zone-rules.mjs --apply    # apply
 *
 * Needs CLOUDFLARE_API_TOKEN with Zone WAF edit on both zones. Runs from the
 * production deploy workflow after the Worker is deployed.
 */

const API = 'https://api.cloudflare.com/client/v4';
const APPLY = process.argv.includes('--apply');
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const FREE_MANAGED_RULESET = '77454fe2d30c4220b5701f6fdfb893ba';

if (!TOKEN) {
  console.error('CLOUDFLARE_API_TOKEN is not set.');
  process.exit(1);
}

/**
 * Paths that must never get the challenge page:
 * - /api/*: called with fetch(); a challenge there is an HTML page the app
 *   cannot show, so requests would just fail once cf_clearance expires.
 * - /_next/*, files with an extension: assets loaded by an already-verified page.
 * - /auth/callback: the OAuth return; a challenge mid-flow can strand the
 *   PKCE verifier.
 * - robots, sitemap, security.txt, og image: crawlers and link previews.
 * Verified bots (cf.client.bot: Google, WhatsApp/Meta link previews, etc.) are
 * also exempt so search results and shared-link cards keep working.
 */
const challengeExempt = [
  'starts_with(http.request.uri.path, "/api/")',
  'starts_with(http.request.uri.path, "/_next/")',
  'starts_with(http.request.uri.path, "/auth/callback")',
  'starts_with(http.request.uri.path, "/.well-known/")',
  'http.request.uri.path in {"/robots.txt" "/sitemap.xml" "/favicon.ico"}',
  'http.request.uri.path.extension ne ""',
  'cf.client.bot',
].join(' or ');

const probeExpr =
  '(starts_with(http.request.uri.path, "/.env") or starts_with(http.request.uri.path, "/.git") or ' +
  'starts_with(http.request.uri.path, "/wp-") or ends_with(http.request.uri.path, ".php") or ' +
  'starts_with(http.request.uri.path, "/phpmyadmin") or http.request.method in {"TRACE" "TRACK" "CONNECT"})';

const otpExpr = '(http.request.uri.path eq "/api/auth/send-otp" and http.request.method eq "POST")';

/** Wraps an expression so it only matches one host (for shared zones). */
const onHost = (host, expr) => (host ? `(http.host eq "${host}" and ${expr})` : expr);

function rulesFor(host) {
  return {
    http_request_firewall_managed: [
      {
        description: 'Cloudflare Managed Free Ruleset',
        expression: 'true',
        action: 'execute',
        action_parameters: { id: FREE_MANAGED_RULESET },
      },
    ],
    http_ratelimit: [
      {
        description: host ? `otp-burst: POST ${host}/api/auth/send-otp` : 'otp-burst: POST /api/auth/send-otp',
        expression: onHost(host, otpExpr),
        action: 'block',
        ratelimit: {
          characteristics: ['ip.src', 'cf.colo.id'],
          period: 10,
          requests_per_period: 5,
          mitigation_timeout: 10,
        },
      },
    ],
    http_request_firewall_custom: [
      {
        description: host ? 'block scanner probes (ossc)' : 'block scanner probes',
        expression: onHost(host, probeExpr),
        action: 'block',
      },
      {
        // The "Verifying you are human" interstitial on page loads. Managed
        // challenge: most people pass automatically in a second or two, and the
        // cf_clearance cookie then skips it for the zone's challenge passage.
        description: 'human check on pages',
        expression: onHost(host, `(http.request.method eq "GET" and not (${challengeExempt}))`),
        action: 'managed_challenge',
      },
    ],
  };
}

// Zones that serve the app. `host` scopes rules when the zone is shared with
// another site (quilonix.in also hosts the separate quilonix site).
const ZONES = [
  { name: 'webuildnow.in', host: null },
  { name: 'quilonix.in', host: 'ossc.quilonix.in' },
];

async function cf(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const summary = (r) => `${r.action.padEnd(17)} ${r.description}`;

if (process.argv.includes('--print')) {
  console.log(JSON.stringify(Object.fromEntries(ZONES.map((z) => [z.name, rulesFor(z.host)])), null, 2));
  process.exit(0);
}

let failed = false;
for (const zone of ZONES) {
  const { json } = await cf('GET', `/zones?name=${zone.name}`);
  const zoneId = json.result?.[0]?.id;
  if (!zoneId) {
    console.error(`zone ${zone.name}: not found or no access`);
    failed = true;
    continue;
  }
  for (const [phase, rules] of Object.entries(rulesFor(zone.host))) {
    const current = await cf('GET', `/zones/${zoneId}/rulesets/phases/${phase}/entrypoint`);
    const before = (current.json.result?.rules ?? []).map(summary);
    const after = rules.map(summary);
    const same =
      JSON.stringify((current.json.result?.rules ?? []).map((r) => [r.description, r.expression, r.action, r.enabled !== false])) ===
      JSON.stringify(rules.map((r) => [r.description, r.expression, r.action, r.enabled !== false]));
    console.log(`\n${zone.name} ${phase}: ${same ? 'up to date' : 'CHANGE'}`);
    if (!same) {
      for (const line of before) console.log(`  - ${line}`);
      for (const line of after) console.log(`  + ${line}`);
    }
    if (APPLY && !same) {
      const res = await cf('PUT', `/zones/${zoneId}/rulesets/phases/${phase}/entrypoint`, { rules });
      if (!res.json.success) {
        failed = true;
        console.error(`  apply failed: ${(res.json.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ')}`);
      } else {
        console.log('  applied');
      }
    }
  }
}

if (!APPLY) console.log('\nDry run. Re-run with --apply to change the zones.');
process.exit(failed ? 1 : 0);
