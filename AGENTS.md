<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project rules (OSSC web)

Rules for anyone, human or agent, changing this repo. Each one exists because
breaking it caused, or would cause, a real bug. README.md is the operator guide;
this file is the contract for code changes.

## Stack and commands

- Next.js 16 (App Router, `src/proxy.ts` instead of middleware), React 19,
  TypeScript strict, Tailwind 3, Supabase (Postgres + GoTrue), Vitest 5.
- Hosted on Cloudflare Workers via `@opennextjs/cloudflare`. Not Vercel.
- Node 24 / npm 11, same as CI. The lockfile is written by npm 11; installing
  with an older npm makes `npm ci` reject it.
- Before claiming a change works, run all of these and report the result:
  ```
  npm run lint        # 0 errors required (existing set-state-in-effect warnings are known)
  npm run typecheck
  npm test
  npm run cf:build    # next build + Workers bundle
  ```
- CI uses `npm ci`. Do not switch it to `npm install`, and do not "fix" a
  lockfile error by deleting the lockfile. Fix the version or peer conflict.
- Pin new dependencies to exact versions (`--save-exact`).
- Every bug fix gets a regression test in `src/lib/*.test.ts` that fails on the
  old code. Put logic that needs testing in a pure function in `src/lib/`, not
  inline in a route.

## Authorization model

- All writes go through API routes using `adminClient()` (service role). It
  bypasses RLS, so every route must check, in this order:
  1. `isSameOrigin(req)` on every mutating method (POST/PATCH/PUT/DELETE),
     returning `crossOriginDenied()`.
  2. `getSessionUser()`; 401 if missing.
  3. `isAdmin(user.email, user.id)` for anything under `/api/admin/*`; 403.
  4. A `rateLimitAll([...])` bucket keyed on user id (plus IP/device where it
     is a public or email-sending endpoint).
- Never write to Supabase from the browser. The `authenticated` role only has
  SELECT on `applications`, `admins` and `admin_invitations`; keep it that way.
- The browser never talks to Supabase at all, not even for auth. Sessions are
  sealed (AES-GCM) httpOnly cookies `ossc_auth.*` managed on the server
  (`src/lib/supabase/server.ts`); the client uses `/api/auth/session`,
  `/api/auth/verify-otp`, `/api/auth/signout` and `/auth/google`
  (`src/lib/session-client.ts`). Client code must not import `@supabase/*`,
  `lib/supabase/*` or `lib/env` (enforced by `session-crypto.test.ts`), and CI
  fails if `supabase.co` appears in `.next/static`.
- Identity is the verified sign-in email (`user.email`), never an email typed
  into a form. Look up, update and delete applications by `user_id` or the
  verified email only.
- `ADMIN_EMAILS` is the break-glass admin list. The console must not remove
  those entries or the caller's own access (`src/lib/reviewers.ts`).

## Application rules

- One application per verified email; USN is unique (DB index); a USN or phone
  already used by another row is refused (409), never merged.
- New rows are inserted with `status: 'pending'`. Applicant edits never touch
  `status`. Accepted or rejected applications cannot be edited by the applicant
  (`canApplicantEdit`), and the update is filtered on status so a decision made
  mid-request still wins.
- Withdrawal is always allowed: the Terms and Privacy pages promise it.
- The application window is read fresh (`getAppSettings(true)`) when
  accepting a submission. Cached settings are only for display.
- Status changes use a conditional update (`.neq('status', status)`). Only the
  request that actually changed the row sends the decision email. Only
  `accepted` and `rejected` notify the applicant. No email on submission.

## Input handling

- Validate on the server even if the form already does: USN via
  `validateUsn` / `validateRegistrationNumber`, phone via `normalizePhone` +
  `isValidPhone`, handles via `src/lib/handles.ts`, URLs via `isValidUrl`
  (http/https only).
- Any user text interpolated into a PostgREST `.or()` filter must go through
  `sanitizeFilterValue`.
- Any user text placed in an email goes through `escapeHtml`.
- Any user text written to CSV/TSV goes through `neutralizeFormula` (already
  applied inside `toCsv`/`toTsv`). A cell starting with `=`, `+`, `-` or `@`
  runs as a formula in the reviewer's spreadsheet. XLSX uses inline strings.
- Unauthenticated endpoints must not reveal who has access or who exists.
  `send-otp` answers every accepted request with `OTP_ACCEPTED_BODY` and runs
  rate limits before the reviewer check; keep new public endpoints the same.
- `send-otp` requires a Turnstile token, verified with `verifyTurnstile`
  (`src/lib/turnstile.ts`) before the rate limits so tokenless scripts cannot
  drain someone else's per-email bucket. It fails closed in production
  (missing secret or Siteverify down means no code). Do not add a bypass.
- Redirect targets from query strings go through `safeRedirectPath`. A prefix
  check is not enough: `/\evil.example` and `/<tab>/evil.example` resolve
  off-site.
- Client IP comes from `getClientIp`, which prefers `cf-connecting-ip`.
  `x-forwarded-for` is client-controlled behind Cloudflare; never key a rate
  limit on it directly.
- Device ids from the `x-device-id` header are untrusted. Only the httpOnly
  `did` cookie counts as a known device (`hasDeviceCookie`).

## Responses and headers

- Every API response carrying applicant or admin data sets
  `Cache-Control: no-store`. Error bodies are generic (`{ error: '...' }`);
  log details server-side with `console.error`, never return stack traces,
  provider messages, or cookie names to the client.
- Security headers live in `next.config.ts` (`headers()`), and for static
  files in `public/_headers`, because Workers static assets bypass
  `next.config.ts`. Change both together.
- CSP has no Supabase origin (the browser never calls it). Adding a
  third-party origin (script, image, connect) means updating the CSP
  deliberately.

## Database migrations

- Files in `supabase/migrations/` use unique 14-digit versions
  (`YYYYMMDDHHMMSS_name.sql`). Supabase tracks migrations by version only, so
  never reuse a prefix, and never rename an applied migration.
- Order matters: grants must be revoked in a migration that sorts after the
  one that granted them (`20260919000600_api_only_writes.sql` is last of its
  set for this reason).
- Migrations must be safe to re-run (`IF NOT EXISTS`, guarded `DO` blocks,
  `DROP POLICY IF EXISTS` before every `CREATE POLICY`, constraints added only
  when absent) and must never delete user data to satisfy a constraint; skip
  with a WARNING instead. Verify by applying every file twice against a
  scratch Postgres (`postgres:17` in Docker with a stub `auth` schema).
- New tables: enable RLS and `REVOKE ALL ... FROM anon, authenticated` in the
  same file that creates them. New functions: revoke EXECUTE from PUBLIC and
  pin `SET search_path` on SECURITY DEFINER functions.

## Cloudflare Workers constraints

- Node.js runtime only. Never add `export const runtime = 'edge'`.
- No outbound port 25, and sockets cannot be shared across requests. SMTP uses
  a fresh, unpooled transport per send (`src/lib/email.ts`). Do not add
  module-level connections, pools or long-lived clients that hold sockets.
- Module-level state (caches, counters, maps) is per isolate and can vanish at
  any time. Never rely on it for correctness; durable limits live in Postgres
  (`rate_limit_hit`).
- `NEXT_PUBLIC_*` must be read with a static `process.env.NEXT_PUBLIC_NAME`
  expression so Next inlines it at build time. `process.env[name]` is not
  inlined.
- The compressed Worker is about 3.4 MiB (Free plan limit 3 MiB, Paid
  10 MiB). Check the size before adding heavy server dependencies.
- No ISR, `revalidateTag` or `revalidatePath`: the incremental cache is
  read-only static assets. Adding any of those needs the R2 cache setup first.
- Every custom domain attached to the Worker must be in `wrangler.jsonc`
  `routes` (wrangler detaches unlisted ones on deploy). Keep
  `workers_dev: false`: production on workers.dev bypasses the zone WAF, rate
  limit and TLS settings documented in README > Zone security.
- PR and version preview URLs (`*-ossc-web.ossc.workers.dev`) must stay
  behind the Cloudflare Access app `ossc-web PR previews`. They skip the zone
  WAF and edge rate limit and talk to production Supabase. Do not disable
  that app or widen its policy beyond named team emails.
- Zone WAF, rate-limit and custom rules live in scripts/cloudflare-zone-rules.mjs,
  applied on every production deploy. Change them there, never only in the
  dashboard. Keep /api/*, /_next/*, /auth/callback and asset paths out of
  the human-check challenge: etch() and the OAuth return cannot complete a
  challenge page.
- New public endpoints that send email or are cheap to abuse need a thought
  about edge rate limiting too; the Free plan's single rule is used by
  `/api/auth/send-otp`.

## Secrets and environment

- Never commit secrets. Gitignored: `.env*` except the `*.example` files,
  `.env.cloudflare`, `.env.worker`, `.dev.vars`, `supabase/.temp`.
- Never put Cloudflare credentials or Worker-only secrets in `.env` or
  `.env.local`: OpenNext bakes every value from those files into the deployed
  bundle.
- Where values live:
  - `NEXT_PUBLIC_*`: GitHub repository variables (build time, public).
  - Server secrets: Worker secrets. Use `wrangler versions secret put|bulk` once
    the Worker has versions; plain `wrangler secret` fails with error 10215 when
    the latest version is not deployed.
  - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`: GitHub secrets (CI) and
    `.env.cloudflare` (local).
- When you add an env var, document it in `.env.example` or
  `.env.worker.example`, and in the README table.
- Do not print secret values in logs, PR comments, or chat. The preview
  workflow redacts Cloudflare credentials before commenting; keep that.

## Git and deploys

- Work on a feature branch and open a PR to `master`. Never push to `master`
  directly or force-push shared branches.
- PRs get a CI run and a preview Worker version (`pr-<n>` alias) with a bot
  comment. Previews use the production Supabase project, so do not test
  destructive flows against real applicant data.
- Merging to `master` deploys production (`deploy.yml`).
- Commit messages and PR descriptions explain the root cause, not only the
  change.

## Writing style

- Plain ASCII in code, comments, docs and commit messages. No em or en dashes,
  no smart quotes.
- Comments explain why (the constraint or the bug that motivated the code),
  not what the next line does.
