# Portrait and contact-security extension

> Historical snapshot: the owner later provided verified social URLs. Their current integration and test results are documented in [SOCIAL-UPDATE.md](SOCIAL-UPDATE.md).

## Repository inspection

Continued the existing committed Next.js project; no redesign or reinitialization. Inspected the current package/lock, components, config, contact API, security/email code, styles, tests, public assets and supplied uploads. Existing four-section content, theme, typography, layout, sender-safe email adapters, request-size limits and validation were retained. The prior limiter was 5/15 minutes with an optional memory fallback; it has been **replaced**, not layered behind or left as a production bypass.

## Photograph provenance

The only supplied personal photograph was `uploads/MyPortfolio.png`, exactly the image attached to this request. Original 864 × 1216 PNG contained XMP metadata. The optimized public WebP is 33,270 bytes at the same dimensions. Sharp quality 92 conversion removed metadata; measured RGB RMS error was approximately 1.01 / 0.98 / 1.13 on the 0–255 channels. This is compression only, no facial/identity generation or edits. The uploaded original remains outside public/; the distributable contains only the metadata-free derivative. Visually reviewed desktop and mobile hero screenshots.

## Social-link result

Searched the actual project config/content/components/public assets and supplied profile information. No verified owner profile URL exists. Both public values remain empty, with safe hide-on-missing behavior, exact profile-shaped HTTPS validation and one reusable component in Home and Contact. Synthetic fixture links are confined to non-published tests. URL validation is not ownership verification; do not fill owner values from a guessed username or search result.

## Rate-limit design

- Shared Redis only: native Redis or HTTPS REST. No in-process quota or override.
- Redis server clock, sorted sets and one Lua transaction cover 600s cooldown, rolling 24h IP/email caps, rolling global caps and duplicate lock.
- Every key uses the same Redis Cluster hash tag; concurrent checks cannot race across app instances.
- IP/email and content fingerprints use keyed HMAC-SHA256, stable secret >=32 characters. Raw PII is absent from limiter keys/values/logs.
- Dedicated trusted canonical IP header only; no implicit trust in client forwarding chains. Production missing identity fails closed. Canonical IPv6/mapped IPv4 handling tested.
- Provider-attempt reservations are not refunded for failed/ambiguous sends. Missing configuration/verification/storage never allows a provider call.
- Separate shared pre-verification request budgets mitigate repeated verifier abuse.
- Redis failures/command timeouts return safe errors. Production durability/noeviction and trusted network/TLS remain operator responsibilities.

## CAPTCHA

Optional real official Turnstile integration, not a mock in application code. Public key gates widget loading; secret used only by the server. Verification checks success, timestamp, action and expected hostname. Missing/expired/invalid/reused tokens fail. Mixed configuration and network failures fail closed. Browser tokens are reset after attempts and expiry. Verified with mocked official responses and an isolated configured-widget browser build; no real Cloudflare credentials were available.

## Upload decision

Attachments are hard-disabled. This is the explicitly permitted safe alternative because no production antivirus/quarantine service has been provided. The API never parses multipart or forwards a file, and JSON file fields cannot bypass the policy. Valid PDF, corrupt/suspicious PDF, renamed executable/HTML/SVG/ZIP, MIME spoofing, over-5MB and harmless EICAR payloads were tested for rejection. No assertion is made that any of these were scanned or structurally analyzed. No public/private upload files are written, so quarantine/cleanup/storage-unavailability tests do not apply. Enabling a UI file input alone would violate the policy.

## Configuration and execution evidence

README contains all variables, deployment instructions, retention behavior and isolated-test commands. QA.md records current actual test totals. `.env.example` contains no credentials and includes only implemented services; no nonfunctional scanner placeholders are presented as integrations. Both email adapters were preserved; acknowledgment tests are mocked, and real inbox delivery remains pending.

## Files changed

See README's organization list and Git diff for the complete source inventory. New security modules separate identity, shared-store transport, Lua rate enforcement, Turnstile and validated config; obsolete in-memory code and the placeholder component were removed. Existing styles were changed only for portrait placement, accessible social taps and contact security messages. New/updated test fixtures cannot be reached through a public Next.js route.
