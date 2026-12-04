# Tohid Pourjalali — Engineering Portfolio

A four-section, single-page Next.js App Router portfolio. The existing design, English copy, typography, theme system and navigation are preserved. Stack: strict TypeScript, Tailwind v4, shadcn/ui-pattern primitives, Lucide, Motion, React Hook Form, Zod, self-hosted Geist fonts, Nodemailer and shared Redis abuse protection.

**Current status:** actual supplied portrait integrated; local implementation and tests pass. No real email delivery or real Cloudflare verification has been performed. Owner-confirmed GitHub and LinkedIn profiles are now integrated. Production email settings, shared Redis credentials, ingress identity settings and a public domain are still required. Attachments are deliberately disabled. See [QA.md](QA.md) and [docs/SECURITY-UPDATE.md](docs/SECURITY-UPDATE.md).

## Troubleshooting

Social icons and names are native direct links that open the owner’s profiles in a new tab. Copy controls are intentionally absent. If an embedded preview blocks popups, use its standalone mode; the website cannot override a parent sandbox. Social navigation does not depend on email configuration.

If the form reports `Message delivery is not configured yet`, configure actual server credentials; `.env.example` alone is not loaded. Run `npm run contact:check` for a secret-safe list of missing settings. See [docs/CONTACT-SETUP.md](docs/CONTACT-SETUP.md) for exact SMTP/API, Redis and restart/redeploy steps. This check does not send email or prove delivery.

## Run locally

Use a supported Node.js LTS (22/24 recommended; framework minimum 20.9) and npm.

```sh
cd portfolio # omit if already here
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Without secrets, the whole website works and the form reports that email delivery is not configured. No external bot widget loads unless its public key is set. No credentials are needed to view the site.

```sh
npm run build
npm run start
# Optional different port:
npm run start -- --port 8080
```

The API requires a Node runtime, not a static export. The server binds to `0.0.0.0` for live-preview compatibility; frontend requests use a relative `/api/contact` URL, never a browser-facing localhost service URL.

## Website and assets

Exactly **Home / About / Skills / Contact**, with education, background and interests inside About. No project, publication, testimonial or blog sections. Dark by default; persistent explicit dark selection; native anchor hashes and history; keyboard-operable mobile navigation; reduced-motion support.

### Owner portrait

- Actual supplied source: `/home/user/uploads/MyPortfolio.png` (864 × 1216). The original remains in the uploads workspace, outside the public website and source package.
- Published derivative: `public/images/tohid-pourjalali-profile.webp` (864 × 1216, **33,270 bytes**, quality 92).
- Converted with Sharp without facial edits, retouching, synthetic content or dimensional changes. Embedded original XMP metadata was removed. No EXIF/XMP/ICC profile is shipped in the derivative.
- `components/sections/portrait.tsx` uses Next Image with `fill`, `preload`, responsive `sizes`, descriptive alt text, a circular 1:1 frame (420px desktop / 336px mobile maximum), `object-fit: cover` and `object-position: 50% 22%`.
- The existing split hero and mobile stacking remain unchanged. Screenshots are under `docs/`.

### Social profiles

The owner supplied and confirmed these exact profiles:

- LinkedIn: `https://linkedin.com/in/tohidpourjalali` (HTTPS version of the supplied address).
- GitHub: `https://github.com/tohidpourjalali`.

`config/social-links.ts` centralizes these owner-confirmed defaults. Optional `NEXT_PUBLIC_LINKEDIN_URL` / `NEXT_PUBLIC_GITHUB_URL` values can override them; blank values use the confirmed defaults. Invalid nonempty overrides remain hidden. Validation rejects non-HTTPS, credentials, query/fragment tracking, unrelated hosts, repository/company paths. URL structure checks are not automatic ownership/account-existence verification; identity confirmation comes from the owner's message.

Both Home and Contact now display locally embedded recognizable GitHub and LinkedIn icons with visible labels, accessible names, 44px tap targets, theme-aware hover/focus styles, new-tab opening, and `rel="noopener noreferrer"`. The icons add no external network requests or dependencies. The reusable component still supports hidden missing links. See [docs/SOCIAL-UPDATE.md](docs/SOCIAL-UPDATE.md).

A résumé link remains hidden unless the actual PDF exists at the configured local `NEXT_PUBLIC_RESUME_PATH`.

## Contact delivery

`POST /api/contact` accepts **text-only JSON**. The server independently validates every field with a strict shared Zod schema. Name, email and message are trimmed; subject is from the fixed allowlist. The honeypot must be empty; the form age must be 2 seconds–24 hours. Bodies are capped at **12,000 bytes**, including streamed bodies without a reliable Content-Length.

Structured responses contain `success`, `code`, `message`, and optional `retryAfter`. Invalid Origin is rejected; no open CORS is enabled. Production must use HTTPS at the deployment ingress and configure an exact `CONTACT_ALLOWED_ORIGIN`. When unset, Origin must match Host. Never forward an untrusted public Host without validation at the reverse proxy.

### SMTP

Configure:

- `EMAIL_PROVIDER=smtp`
- `CONTACT_TO_EMAIL`: actual owner destination.
- `CONTACT_FROM_EMAIL`: provider-authorized sender.
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`.
- `SMTP_PORT=587` / `SMTP_SECURE=false` for required STARTTLS, or port 465 / secure true for implicit TLS.

Certificate validation is not disabled. Anonymous/plaintext SMTP is not supported. The server requires the recipient to appear in the provider's accepted-recipient list.

### Resend

Configure `EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`, `CONTACT_TO_EMAIL` and a provider-verified `CONTACT_FROM_EMAIL`. Unused SMTP variables may remain empty. Success requires a successful provider response **and a nonempty provider email ID**.

Both adapters use a fixed server-owned From, validated visitor Reply-To, an allowlisted subject and plain-text message content. There is no attachment argument or HTML-email path. Missing configuration makes no provider request. Failures expose no provider secrets or stack traces.

**Provider acceptance is not proof of inbox delivery.** Before public launch, verify sender/domain authorization, SPF/DKIM/DMARC, send a real staging message, inspect the provider logs, confirm inbox receipt and test Reply-To. All current success/failure adapter tests use mocks.

## Shared rate limiting — no memory fallback

Use either:

1. `REDIS_URL`: a standard Redis connection; prefer `rediss://` for remote TLS. `redis://` is appropriate only on a trusted private network; or
2. `RATE_LIMIT_REDIS_URL` plus `RATE_LIMIT_REDIS_TOKEN`: an Upstash-compatible HTTPS REST endpoint, used when `REDIS_URL` is blank.

A missing, unreachable or malformed store response fails closed with 503 and **no email is sent**. The old `CONTACT_ALLOW_MEMORY_RATE_LIMIT` setting has been removed and does not bypass the new requirement, even for local development. You can still view the site and use its unconfigured-email state without Redis.

### Limits

| Server variable                     | Default | Enforced configuration bounds                      |
| ----------------------------------- | ------- | -------------------------------------------------- |
| `CONTACT_RATE_LIMIT_WINDOW_SECONDS` | 600     | 600–86,400                                         |
| `CONTACT_RATE_LIMIT_MAX_PER_WINDOW` | 1       | Exactly 1; cannot weaken the short-window baseline |
| `CONTACT_DAILY_LIMIT`               | 5       | 3–5                                                |
| `CONTACT_DAILY_WINDOW_SECONDS`      | 86,400  | 86,400–604,800; never shorter than 24h             |
| `CONTACT_GLOBAL_WINDOW_SECONDS`     | 3,600   | 600–86,400                                         |
| `CONTACT_GLOBAL_LIMIT`              | 20      | 1–1,000                                            |
| `CONTACT_GLOBAL_DAILY_LIMIT`        | 100     | 1–10,000                                           |

The same rolling daily limit also applies per keyed email address, in addition to IP—not instead of it. A separate shared pre-verification request budget is 12 requests/IP/minute and 200 requests globally/minute to limit repeated bot-verification calls. This request budget does not itself consume email allowances.

Atomic Redis Lua uses **Redis TIME**, sorted-set sliding windows, unique attempt IDs and one Cluster hash slot. It checks every IP/email/global budget and duplicate lock before reserving all budgets in the same operation. There is no midnight reset and no application-instance-local allowance. Duplicate suppression lasts the configured short window. Retry-After is calculated from the actual limiting events.

Reservations occur immediately before calling the email provider. Failed, timed-out or uncertain delivery attempts retain the reservation; automatic retries must not create duplicate emails or evade limits. Store failures never cause a send. For reliability across Redis restarts, use managed durability or persistence/AOF, replication as appropriate, restricted credentials and **noeviction**. Do not flush/evict active limiter keys in production. All app replicas must share the same Redis database and hashing secret. Isolate staging from production.

### Trustworthy IPs and privacy

- Set `CONTACT_TRUSTED_IP_HEADER` to **one dedicated, canonical IP header that the hosting ingress overwrites**, after it strips client-supplied copies. Do not use an appended arbitrary X-Forwarded-For chain.
- The code rejects comma-separated chains, malformed IPs and scoped IPv6; it canonicalizes IPv6 and IPv4-mapped addresses so alternative representations cannot change identity.
- Production sending fails closed when the trusted header or valid IP is absent. Without the header, nonproduction traffic shares an unidentified development bucket; this is not represented as real per-IP identification.
- In Vercel, verify current platform guarantees for the chosen canonical header before configuring it. On a VPS, restrict access to the application port and have the trusted proxy overwrite a dedicated header from its actual peer address. Never trust a header merely because the client named it correctly.
- `CONTACT_HASH_SECRET` must be at least 32 characters: generate privately with `openssl rand -hex 32`. Keep it stable across instances and active windows. Changing it resets identity namespaces, so rotate deliberately.
- Redis stores HMAC-SHA256 IP/email/fingerprint keys, random attempt IDs, timestamps, counters and TTLs—not clear IPs, email addresses, message text or uploaded files. Default attempt history expires after 24h inactivity; old events are pruned on access. Request counters expire in one minute. CAPTCHA tokens are not retained. The provider receives only the normal contact message and Reply-To data. Cloudflare receives the token and trusted IP only when enabled.

## Optional Cloudflare Turnstile

Set **both** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public, at build time) and `TURNSTILE_SECRET_KEY` (server only), then rebuild/redeploy. Setting only one fails closed. No keys leaves this layer disabled for local development; enable it for public production use.

The explicit compact widget fits narrow form layouts. The form waits for verification, clears expired tokens and reinitializes the widget after every submission attempt. The server calls only the official `https://challenges.cloudflare.com/turnstile/v0/siteverify`, checks `success`, hostname, `action=contact`, challenge age, and treats Cloudflare's invalid/expired/reused responses as rejections. Missing tokens are rejected when enabled; verification-service errors return a safe temporary error. No secret is sent to the browser.

CSP includes only the Cloudflare challenge origin, and only when a public key is configured. All other assets are self-hosted. Current server verification tests mock Cloudflare; the separate configured-widget Chromium suite intercepts the official script with a clearly synthetic test widget. **No real Cloudflare account/key or live challenge has been validated.**

## Attachments — deliberately disabled

There is **no upload input, upload parser, PDF parser, quarantine directory, public upload route, malware-scanner integration, or email attachment path**. The form explains that attachments are unavailable. Multipart and file content types are rejected before body parsing; JSON attachment/file fields are explicitly rejected. Text-only messages remain available when email/security configuration is present.

No file type is currently accepted—not even a clean PDF. The requested future ceiling is PDF-only, one file under 5 MB, but it is **not an enabled upload feature or a claim of validated PDF safety**. No `UPLOAD_MAX_SIZE_BYTES` or scanner variables are included because no scanner is installed. A future implementation must first provide signature/MIME/extension checks, structural PDF parsing, private quarantine, real fail-closed scanning, random names, bounded parsing, cleanup and audited email forwarding. Do not turn uploads on with a cosmetic flag.

Tests submit harmless PDF, executable-signature, HTML, SVG, archive, corrupted/suspicious, MIME-spoof and EICAR fixtures, including an oversized 5MB file. All are rejected without storage/scanning/sending. These verify **the deny-all policy**, not malware detection or PDF parsing. Quarantine/cleanup acceptance tests are inapplicable while no storage path exists.

## Metadata and optional public values

`NEXT_PUBLIC_SITE_URL` enables the canonical, sitemap entry, absolute social-image metadata and indexing only after the actual HTTPS production domain is known. Without it, canonical/social absolute URLs are omitted, robots disallows crawling and the sitemap is empty. The favicon and locally generated social card remain available. No domain or social account was invented.

`NEXT_PUBLIC_CONTACT_EMAIL` is an optional owner-verified displayed mail link, independent of the private destination. `NEXT_PUBLIC_RESUME_PATH` requires a real file in public. Changing any NEXT_PUBLIC value or public asset requires rebuilding.

## Project organization / changed files

- `components/sections/portrait.tsx` and `public/images/tohid-pourjalali-profile.webp`: actual portrait, replacing the old placeholder component.
- `config/social-links.ts`, `config/site.ts`, `components/layout/social-links.tsx`: central verified-only social configuration, safe links in existing Home/Contact placements.
- `config/contact-security.ts`: validated server limits and fixed disabled-upload policy.
- `lib/security/identity.ts`, `redis.ts`, `rate-limit.ts`, `turnstile.ts`: canonical identity, keyed hashing, shared stores, atomic rolling limits, official verification.
- `app/api/contact/route.ts`, `lib/security/abuse.ts`, `lib/validation/contact.ts`: hardened text-only handler and schema.
- `components/forms/contact-form.tsx`, `turnstile.tsx`: loading/results, CAPTCHA and cooldown, explicit no-attachment policy.
- `app/globals.css`, `next.config.ts`: minimal portrait/contact styles and conditional Cloudflare CSP; original design preserved.
- `tests/unit.test.ts`, `tests/security.integration.ts`, `tests/fixtures/limiter-worker.ts`, `tests/site.spec.ts`, `tests/turnstile.config.ts`, `tests/turnstile.configured.ts`: updated/executed tests.
- `.env.example`, package/lock, lint/format/git ignores and documentation updated; Redis client is the only new production dependency.

## Checks and tests

```sh
npm run check                 # strict types, ESLint, unit/handler tests, production build
npm run format:check
npm audit --audit-level=moderate
npx playwright install --with-deps chromium
# Start npm run start in another terminal, without real provider/CAPTCHA credentials for stock browser tests:
npm test
```

For real Redis tests, install `redis-server` locally and start an **isolated loopback test instance**:

```sh
redis-server --bind 127.0.0.1 --port 6380 --save '' --appendonly no --protected-mode yes
# Another terminal:
npm run test:security
```

The suite connects to loopback **DB 15**, clears that database between cases, and refuses non-loopback or non-15 test URLs. Never point it at a shared production store. You may set `REDIS_TEST_URL=redis://127.0.0.1:6380/15`. Boundary tests seed real timestamped Redis events instead of waiting an actual 24 hours. One test launches two independent Node processes against the same Redis. Email providers remain mocked.

Configured CAPTCHA browser fixture (no real credentials, separate output/server):

```sh
PORTFOLIO_TEST_BUILD_DIR=.next-ui-fixture NEXT_PUBLIC_TURNSTILE_SITE_KEY=fixture-public-key npm run build
PORTFOLIO_TEST_BUILD_DIR=.next-ui-fixture NEXT_PUBLIC_TURNSTILE_SITE_KEY=fixture-public-key npm run start -- --port 3002
# Another terminal:
npm run test:turnstile
```

Stop the fixture server and remove `.next-ui-fixture` afterward, then rebuild normally. Next may add fixture type paths to tsconfig; remove those optional generated includes after cleanup. The fixture key is a synthetic test label, not a valid Cloudflare credential. `PORTFOLIO_TEST_BUILD_DIR` must remain unset in normal deployments.

## Deployment

### Vercel

1. Push to your own Git repository and import the project root (the folder containing package.json). No remote has been created/pushed here.
2. Use the Next.js preset, supported Node LTS, `npm ci` and `npm run build`; keep default output/runtime settings.
3. Configure a verified sender, destination, SMTP or Resend credentials, shared Redis URL/REST token, stable hashing secret and a verified canonical ingress-IP header. **There is no serverless memory exception.**
4. Set exact production `CONTACT_ALLOWED_ORIGIN` and confirmed `NEXT_PUBLIC_SITE_URL`, both using the real HTTPS origin. Configure verified public/social values only when supplied.
5. Configure both Turnstile keys for the actual public hostname and rebuild so the widget and CSP are included. Keep previews isolated and unindexed, with correct allowed-origin/Cloudflare hostname settings.
6. Deploy, attach the actual domain, enforce HTTPS and verify the real provider/inbox, CAPTCHA and distributed limit behavior in staging before public launch.

The API is Node, not Edge, with a 30-second budget. Ensure the host permits SMTP egress, or use the HTTPS email API. Use managed Redis durability/TLS and sufficient capacity; Redis unavailability intentionally disables sends, not protection.

### VPS

Use a non-root Node process under a supervisor with a trusted TLS reverse proxy. Restrict direct application-port access. Overwrite the dedicated canonical-IP header from the actual peer address, forward a validated public Host, enforce HTTPS, add appropriate HSTS and ingress size/time/rate limits, and keep secrets outside Git. Configure shared durable Redis even on a single instance; no in-memory bypass exists. Default JSON size is small; attachment buffering must not be enabled at the proxy/application.

The baseline CSP allows Next inline hydration/theme bootstrap; it is not a nonce-based strict CSP. Frame embedding remains permitted for Arena preview; operators may add frame-ancestors for their own public deployment.

## External requirements still pending

- Owner receiving address, provider-authorized sender and actual SMTP/API credentials: not supplied; real email unverified.
- Production Redis connection/credentials, stable private hashing secret, trusted ingress/IP configuration: not supplied. Local isolated Redis tests do not establish public deployment reliability.
- Cloudflare Turnstile keys and real hostname setup: not supplied; optional layer inactive in the normal preview.
- Actual production domain, DNS/TLS and hosting-account deployment: not supplied/performed.
- Malware scanning/private quarantine infrastructure: absent; attachments hard-disabled, not simulated.
- Optional résumé and public email: absent. The actual portrait is now present; university/employer/date details remain omitted rather than invented.
