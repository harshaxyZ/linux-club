# OpenSource Students Club (OSSC)

<div align="center">

[![Production Deployment](https://img.shields.io/badge/Production-webuildnow.in-111111?style=flat-square&logo=cloudflare&logoColor=white)](https://webuildnow.in)
[![Next.js](https://img.shields.io/badge/Next.js-16%20Turbopack-111111?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-111111?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20Auth-111111?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-111111?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](LICENSE)

<br />

**Official web portal and member application platform for the OpenSource Students Club (OSSC) at Don Bosco Institute of Technology (DBIT).**

[Live Application](https://webuildnow.in) &nbsp;|&nbsp; [Membership Portal](https://webuildnow.in/apply) &nbsp;|&nbsp; [Executive Console](https://webuildnow.in/admin)

</div>

---

## Overview

The OSSC platform is an engineering-focused web application designed with a minimalist monochrome palette and crimson accents. The platform provides interactive system utilities, real-time member registrations, automated email notifications, and an executive administration dashboard.

---

## Architecture and Core Modules

### 1. Landing Page
A monochrome hero with typewriter headline, tech marquee, domain tracks, recruitment process, first-month roadmap, and Discord/GitHub links.

### 2. Member Application Pipeline (`/apply`)
A structured intake system featuring:
- Client-side input validation and 10-digit mobile number normalization.
- Aggregation of developer profiles (GitHub, LinkedIn, LeetCode, Codeforces, HackerRank).
- Authentication verification via Supabase GoTrue (Google OAuth and Email OTP).
- No email on submission: applicants are sent to the WhatsApp group, and the only mail sent is the accept or reject decision.
- Once a reviewer accepts or rejects an application, the applicant can no longer edit it. Withdrawal is always allowed, as the Terms promise.

### 3. Executive Administration Dashboard (`/admin`)
A protected management workspace featuring:
- Multi-dimensional filtering by academic year, application status, and full-text search.
- Review workflow (Pending, Under Review, Accepted, Rejected), with exactly one decision email per change.
- CSV / XLSX export utility for candidate records.
- Application window control (open/close toggle and deadline).
- Reviewer management: invite, list and remove reviewers. `ADMIN_EMAILS` entries and your own access cannot be removed from the console.

### 4. High-Performance Design System
- GPU-accelerated layer promotion (`translate3d`, `will-change`) for 120 FPS rendering.
- Subpixel font rendering with `Plus Jakarta Sans` and `JetBrains Mono`.
- Browser autofill color correction for dark theme inputs.

---

## Technology Stack

| Layer | Specifications |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS, Custom Token Architecture |
| **Icons & Motion** | Lucide React, Framer Motion |
| **Database & Auth** | Supabase PostgreSQL, Row-Level Security (RLS), GoTrue Auth |
| **Email Service** | Resend, SMTP2GO and Brevo in round-robin |
| **Hosting & CI/CD** | Cloudflare Workers via `@opennextjs/cloudflare`, deployed by GitHub Actions |
| **Tests** | Vitest (`src/lib/**/*.test.ts`) |

---

## Getting Started

### Prerequisites

- Node.js 24 (same as CI; the lockfile is written by npm 11, which ships with Node 24)
- npm
- Supabase Project Instance
- At least one email provider (Resend, SMTP2GO or Brevo)
- A Cloudflare account (for deploying)

### Local Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/harshaxyZ/linux-club.git
   cd linux-club
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**: copy `.env.example` to `.env.local` and fill it in. Every key is documented there. Do not put Cloudflare credentials in it (see [Cloudflare](#cloudflare-hosting)).

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Access the application at `http://localhost:3000`.

5. **Checks** (the same ones CI runs):
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run cf:build   # next build + Workers bundle
   ```

6. **Run the Workers build locally** (in workerd, the same runtime as production):
   ```bash
   npm run preview
   ```
   OpenNext officially supports Windows only on a best-effort basis. If `preview` misbehaves on Windows, use WSL or rely on CI.

---

## Directory Structure

```
linux-club/
├── src/
│   ├── app/
│   │   ├── account/          # User profile view
│   │   ├── admin/            # Executive administration portal
│   │   ├── api/
│   │   │   ├── admin/invite/ # Admin invitation handler
│   │   │   └── apply/        # Application processor & Resend dispatcher
│   │   ├── apply/            # Member application portal
│   │   ├── globals.css       # Performance utilities and design tokens
│   │   ├── icon.svg          # Vector favicon
│   │   ├── layout.tsx        # Root layout, fonts, and metadata
│   │   └── page.tsx          # Landing page
│   ├── components/
│   │   ├── home/             # Landing page sections (Hero, Terminal, Focus Areas)
│   │   ├── layout/           # Global Header and Footer
│   │   └── ui/               # Reusable UI primitives
│   └── lib/
│       ├── supabase/         # Client and server database clients
│       ├── *.test.ts         # Vitest unit tests
│       └── utils.ts          # Helper utilities
├── supabase/
│   └── migrations/           # Database schemas, policies, and seeds (14-digit versions)
├── public/_headers           # Headers for static assets on Cloudflare
├── open-next.config.ts       # OpenNext (Cloudflare adapter) config
├── wrangler.jsonc            # Worker name, bindings, domains
├── .env.example              # App env vars (local .env.local)
├── .env.worker.example       # Worker runtime secrets template
├── .env.cloudflare.example   # Deploy credentials template (local deploys only)
├── LICENSE                   # MIT License
├── package.json              # Project dependencies and scripts
├── tailwind.config.js        # Design tokens and theme configuration
└── tsconfig.json             # TypeScript compiler configuration
```

---

## Security and Data Protection

- **Row-Level Security (RLS)**: Enforced across all PostgreSQL tables (`applications`, `admins`, `admin_invitations`, `rate_limits`). The `anon` role has no privileges on any of them, `authenticated` cannot write `status` or `user_id` (column-level grants), and `public.is_admin()` is executable only by `authenticated`.
- **Server Route Isolation**: Sensitive database transactions and email dispatches execute on Next.js server routes using isolated service keys. The service-role client bypasses RLS, so every route performs its own authorization check first.
- **Identity**: An application is keyed to the address the applicant proved control of (Google or email OTP), never to the email typed into the form.
- **Supabase is server-only**: the browser never receives the Supabase URL, anon key, a JWT or an `sb-<ref>` cookie. Sessions are AES-GCM sealed httpOnly cookies (`ossc_auth.*`, key `SESSION_SECRET`); sign-in, session lookup and sign-out go through `/api/auth/*` and `/auth/google`. With `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` set, Google sign-in runs on this domain end to end (code + PKCE, then `signInWithIdToken`); without them, or on PR previews, it falls back to Supabase's hosted flow, whose redirect still shows the project. CI fails if `supabase.co` appears in the client bundle.
- **Abuse controls**: Durable per-user, per-IP and per-device rate limits stored in Postgres (`rate_limit_hit`), same-origin enforcement on every mutating route, a device cookie, and a Cloudflare Turnstile token on every email-code request (verified server-side, fail closed).
- **Headers**: CSP, HSTS with preload, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, plus `no-store` and `noindex` on every route that returns or displays applicant data.
- **Route Protection**: `/admin` and `/account` are `noindex, nofollow, noarchive` and disallowed in `robots.txt`.

### Operator checklist

Things the code cannot do for you. Verify after any new deployment or project restore:

1. **Apply all migrations** in `supabase/migrations/` in filename order (`supabase db push`, or paste each file in the SQL editor). Versions are unique 14-digit timestamps; the order matters, because `20260919000600_api_only_writes.sql` must run after `20260919000200_profiles_languages_rls.sql` or signed-in users keep direct write access to `applications`. Without them the durable rate limiter silently falls back to a per-instance in-memory limiter, and the function grants stay open. If an older database was migrated by hand under the previous `20260919_*.sql` names, re-run `20260919000600_api_only_writes.sql` and run `20261001000000_reviewer_removal.sql` (needed to remove reviewers from the console).
2. **Disable public sign-ups**: Supabase Dashboard, Authentication, Sign In / Providers, turn off *Allow new users to sign up*. Google OAuth and the app's OTP flow both create users through the admin API and are unaffected. Leave the Email provider itself enabled or OTP verification breaks.
3. **Redirect URLs**: Authentication, URL Configuration. Site URL `https://webuildnow.in`, and Redirect URLs must include `https://webuildnow.in/auth/callback` (plus `http://localhost:3000/**` for local work).
4. **Email providers**: Resend, SMTP2GO (`SMTP_*`) and Brevo are tried in **round-robin** order, so one provider being down or IP-blocked does not stop sign-in codes. Leave `PRIMARY_EMAIL_PROVIDER` empty for pure rotation, or set it to `resend` / `smtp` / `brevo` to pin the first attempt. Each provider needs its sending domain verified on its own side: SMTP2GO under *Sending > Verified Senders*, Resend under *Domains*, Brevo under *Senders & IPs*. An unverified domain returns `550 From header sender domain not verified` and the rotation moves on to the next provider.
5. **Email authentication DNS**: the apex domain needs an SPF record covering every provider actually used, and each provider needs its DKIM records published. `_dmarc.webuildnow.in` is `p=quarantine`, so any provider without aligned DKIM or SPF has its mail quarantined. Resend is set up on `send.webuildnow.in`; SMTP2GO and Brevo are not yet.
6. **Environment variables**: paste them as plain text. A UTF-8 BOM or zero-width character in `NEXT_PUBLIC_SUPABASE_URL` breaks every Supabase call in the deployed bundle. The code strips these defensively, but clean values are better. On PowerShell use `Set-Content -Encoding utf8NoBOM`.
7. **Turnstile** (email-code sign-in): the widget's hostnames (Dashboard > Turnstile > widget > Hostname management) must include `webuildnow.in`, `ossc.quilonix.in` and `ossc.workers.dev` (PR previews), or the widget errors on that host. Set `TURNSTILE_SECRET_KEY` as a Worker secret **before** deploying code that checks it: production refuses every email code without it. The server also checks the token's hostname and action (`send-otp`).
8. **Sessions and Google**: `SESSION_SECRET` must be a Worker secret (sign-in fails closed without it). For Google sign-in that never touches `supabase.co` in the browser, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (the client already configured in Supabase > Authentication > Providers > Google, whose ID must be in its Client IDs list), `GOOGLE_REDIRECT_HOSTS=ossc.quilonix.in`, and add `https://webuildnow.in/auth/google/callback` and `https://ossc.quilonix.in/auth/google/callback` under Authorized redirect URIs in Google Cloud > Clients. Until then, Google uses Supabase's hosted flow.

---

## Cloudflare Hosting

The app runs on Cloudflare Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare). `npm run cf:build` produces `.open-next/`, and `wrangler.jsonc` describes the Worker (`ossc-web`), its static assets, and the `IMAGES` binding used by `next/image`.

### Where each value lives

| What | Where | Why |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_*` | GitHub repository **variables** | Inlined into the bundle at build time. Public by design. |
| Server secrets (`SUPABASE_SERVICE_ROLE_KEY`, email keys, `ADMIN_EMAILS`, `GITHUB_TOKEN`, `TURNSTILE_SECRET_KEY`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_HOSTS`) | Worker **secrets** (`wrangler versions secret bulk`) | Read at runtime, survive deploys, never in git or CI logs. |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub repository **secrets** | Lets Actions deploy. |

Never put Cloudflare credentials in `.env` or `.env.local`: OpenNext copies every value from those files into the deployed Worker. For the same reason, deploy through CI rather than `npm run deploy` from a machine with a filled-in `.env.local`. A local deploy bakes those values into the bundle, where they take effect alongside the Worker secrets.

### One-time setup

1. **API token.** Cloudflare dashboard > My Profile > API Tokens > Create Token > template **Edit Cloudflare Workers**. Under Account Resources pick only the club's account. Under Zone Resources pick `webuildnow.in` once its DNS is on Cloudflare (needed for the custom domain). Copy the token: it is shown once.
2. **Account ID.** Dashboard > Workers & Pages > Account details in the right sidebar.
3. **GitHub secrets.** Repository > Settings > Secrets and variables > Actions > *Secrets*: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. **GitHub variables.** Same page > *Variables*: add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DISCORD_URL`, `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_LINKEDIN_URL`, `NEXT_PUBLIC_WHATSAPP_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
5. **GitHub environment.** Settings > Environments > New environment `production` (the deploy job uses it; add required reviewers there if you want a manual approval gate).
6. **Worker secrets.** Locally, authenticate with `npx wrangler login`, then:
   ```powershell
   Copy-Item .env.worker.example .env.worker
   # edit .env.worker with the real values
   npx wrangler versions secret bulk .env.worker
   Remove-Item .env.worker
   ```
   If the Worker does not exist yet, wrangler offers to create it. Check with `npx wrangler versions secret list`. Plain `wrangler secret` fails with error 10215 once a PR preview has uploaded a version that is not deployed.
7. **First deploy.** Push to `main` (or run the *Cloudflare Production Deployment* workflow manually). The site comes up at `https://ossc-web.<your-subdomain>.workers.dev`.
8. **Supabase redirect URLs.** Authentication > URL Configuration > Redirect URLs, add:
   - `https://webuildnow.in/**` and `https://ossc.quilonix.in/**` (production domains)
   - `https://*-ossc-web.ossc.workers.dev/**` (every PR preview, e.g. `pr-4-ossc-web...`)

   Google sign-in fails on any host not in that list. Production no longer answers on `ossc-web.ossc.workers.dev`, so that entry can go.

### Cutover from Vercel

Done on 2026-10-02: `webuildnow.in` is on Cloudflare nameservers and served by the Worker. Remaining clean-up:

1. Delete the Vercel project (or disconnect its Git integration) so it stops building, and remove the `VERCEL_*` GitHub secrets.
2. Add the DNSSEC DS record at the registrar (see below).

### Zone security (webuildnow.in)

The managed ruleset, rate limit and custom rules for both zones are defined in `scripts/cloudflare-zone-rules.mjs` and applied by the production deploy (`node scripts/cloudflare-zone-rules.mjs` alone prints the plan). Edit the script, not the dashboard: the deploy overwrites those three phases. The other settings below (TLS, Bot Fight Mode, DNSSEC) are still set in the dashboard.

| Setting | Value | Why |
| :--- | :--- | :--- |
| SSL/TLS mode | Full (strict) | No unauthenticated hop. |
| Always Use HTTPS | On | Plain HTTP redirects at the edge. |
| Minimum TLS | 1.2 (1.3 on) | Drops TLS 1.0/1.1. |
| Edge HSTS | Off | The app already sends HSTS with preload; two sources can disagree. |
| Managed rules | Cloudflare Managed Free Ruleset | Blocks common exploit payloads. |
| Rate limiting rule | `otp-burst`: POST `/api/auth/send-otp`, 5 per 10 s per IP, block 10 s | Stops email-code bursts before the Worker runs or any email is sent. The app's hourly limits still apply. The Free plan has one rule slot. |
| Human check | `human check on pages`: Cloudflare managed challenge ("Verifying you are human") on page loads. Exempt: `/api/*`, `/_next/*`, `/auth/callback`, `/.well-known/*`, robots/sitemap/favicon, any path with a file extension, and verified bots (search engines, link previews) | Stops bots before they reach the sign-in and apply pages. Most people pass automatically; the `cf_clearance` cookie then skips it for the challenge passage (30 min). API calls are exempt because `fetch()` cannot show a challenge page. |
| Custom rule | `block scanner probes`: `/.env*`, `/.git*`, `/wp-*`, `*.php`, `/phpmyadmin*`, TRACE/TRACK/CONNECT | Never valid here; blocked at the edge. |
| Bot Fight Mode | On | Re-test Google sign-in and email OTP if login problems appear. |
| Security level / Browser Integrity Check | Medium / On | Defaults, kept. |
| DNSSEC | Enabled, pending | Becomes active once the DS record is added at the registrar (GoDaddy > DNS > DNSSEC): key tag `2371`, algorithm `13`, digest type `2`, digest `0B71A4AA698EA0C0804DA5FD525539AF0D19687C139390F3C2FA67EA8BCBA077`. |
| workers.dev | Off for production (`workers_dev: false`) | `ossc-web.ossc.workers.dev` would bypass every rule above. |
| PR / version previews | Cloudflare Access app `ossc-web PR previews` on `*-ossc-web.ossc.workers.dev`, policy `ossc-web previews - team` (allow-listed emails, one-time PIN, 24 h session) | Previews are outside the zone, so the WAF and `otp-burst` do not apply, and they use the production Supabase project. Access blocks everyone else before the Worker runs. Add or remove people under Zero Trust > Access > Policies. |

Every custom domain on the Worker is listed in `wrangler.jsonc` `routes`: wrangler publishes custom domains with `override_scope`, so one added only in the dashboard is detached on the next deploy.

### Workers-specific behaviour

- **SMTP**: outbound port 25 is blocked on Workers, and sockets cannot be reused across requests, so `src/lib/email.ts` opens a fresh connection per send. Use `SMTP_PORT` 2525, 587 or 465.
- **Client IP**: rate limits key on `cf-connecting-ip`, which Cloudflare sets and clients cannot spoof.
- **proxy.ts**: the Node.js proxy (middleware) is supported by OpenNext as experimental. CI builds it on every PR.
- **Images**: `next/image` is optimised through the Cloudflare Images binding, billed per unique transformation beyond the free allowance. Set `images.unoptimized: true` in `next.config.ts` and drop the `images` binding if you would rather not use it.
- **Logs**: `observability` is enabled; view them under Workers & Pages > ossc-web > Logs, or stream with `npx wrangler tail`.
- **Previews**: each PR uploads a Worker version with alias `pr-<number>` (`https://pr-<number>-ossc-web.ossc.workers.dev`). The workflow posts the URL as a PR comment, or the last 80 log lines if it fails. Previews are behind Cloudflare Access (team emails only, see Zone security) and share the production Supabase project.

---

## License

This project is open-source software licensed under the [MIT License](LICENSE).
