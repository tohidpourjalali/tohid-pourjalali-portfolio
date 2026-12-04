# Latest dark-default update

Dark is now the first-visit/server-rendered default independent of OS preference, including blocked storage and JavaScript-disabled browsing. Explicit saved Light/Dark choices still persist and the bootstrap prevents a loading flash. Header hydration snapshot matches the dark server default.

Executed: TypeScript, ESLint, production build and 37 browser tests passed, including the new default, persistence, unavailable-storage and no-JavaScript scenarios. Older statements about Light being the default below are historical and superseded. No API or security changes.

---

# Latest circular-portrait update

The owner requested a round photo frame. The actual supplied WebP is unchanged; only layout clipping changed to a square 1:1 circular frame with a subtle 6px inset ring, 420px desktop maximum and 336px mobile maximum. Object position remains 50% 22% to keep the complete hairline, face and shoulders cleanly framed. Removed the old rectangular corner markers and inset rectangle.

Executed: TypeScript, ESLint, production build and all **35 browser tests passed**, including circular geometry/clipping, image loading and crop checks at 320/375/430/768/1024/1280/1440px, both-theme responsive checks and the four axe audits. Reviewed desktop/mobile hero screenshots. No email/security behavior changed and specialized API/Redis suites were not rerun for this visual-only update.

---

# Latest direct-link update

Per the owner's request, removed the Copy link component and its styles from all views. GitHub/LinkedIn names and icons remain native direct HTTPS links, opening in a new tab with noopener/noreferrer. Standalone click navigation is tested against intercepted destination fixtures; the embedded-view test now verifies only direct anchors and no copy/address controls. Parent-imposed sandbox restrictions are not overridden.

Latest checks: 39 unit/API tests and 35 browser/HTTP tests passed; TypeScript, lint, formatting and production build passed. Security/API behavior is unchanged. Earlier notes about copy fallback below are historical and superseded.

---

# Latest troubleshooting update

Profile URLs were retrieved successfully; native anchor clicks open the exact destinations in standalone Chromium tests. A restricted iframe reproduced popup blocking (`allow-popups` missing). Embedded Copy link controls now reveal a selectable address if the parent also denies clipboard access. The parent sandbox is not bypassed and external security attributes remain intact.

**39 unit/API tests and 35 browser/HTTP tests passed** for this update; strict types, ESLint and production build passed. Formatting was checked. `npm run contact:check` correctly reports missing email/security configuration and exits 1 without printing secret values or contacting providers. Real email remains unconfigured and unverified. See [docs/CONTACT-SETUP.md](docs/CONTACT-SETUP.md). Earlier specialized Redis/Turnstile test evidence is retained below and was not rerun for this troubleshooting change.

---

# Latest social-link update

The owner subsequently supplied both profile URLs. Home and Contact now display `https://github.com/tohidpourjalali` and `https://linkedin.com/in/tohidpourjalali` with recognizable inline icons. The earlier “not supplied/hidden” statements below describe the preceding security-extension snapshot, not the current site.

Latest executed checks for this update: **37 unit/API tests passed**, **33 Chromium/browser tests passed**, TypeScript/ESLint/formatting/production build passed. Browser assertions check both exact URLs in both locations, icons, accessible names, new-tab security attributes, tap target height, dark mode and mobile overflow. The four axe audits also passed in this browser run. Live third-party account existence was not independently checked; URLs were confirmed by the owner. The previous 17 real-Redis and 3 configured-CAPTCHA tests were not rerun for this social-only change; their implementations are unchanged.

See [docs/SOCIAL-UPDATE.md](docs/SOCIAL-UPDATE.md). Previous detailed security evidence is retained below.

---

# QA / completion report — portrait and security extension

Executed locally on 3 December 2026 against the actual continued project. The original design and four-section structure were preserved. This report supersedes the earlier placeholder/memory-limiter QA results.

## Actual results

| Check                                               | Executed result                                                                         |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Strict TypeScript                                   | PASS, `tsc --noEmit`                                                                    |
| ESLint                                              | PASS, no warnings/errors                                                                |
| Formatting                                          | PASS                                                                                    |
| Production build                                    | PASS, Next.js App Router / Node contact handler                                         |
| Unit / handler / adapter / policy tests             | **36 passed, 0 failed**                                                                 |
| Real Redis integration tests                        | **17 passed, 0 failed**                                                                 |
| Normal Chromium browser / HTTP tests                | **32 passed, 0 failed**                                                                 |
| Isolated configured-CAPTCHA browser tests           | **3 passed, 0 failed**                                                                  |
| Total automated cases                               | **88 passed**, no skipped cases                                                         |
| Axe WCAG A/AA audit                                 | **0 violations** in four complete-page audits: 375px and 1280px, both themes            |
| Dependency audit                                    | **0 known vulnerabilities** reported at execution time                                  |
| Real SMTP/Resend inbox delivery                     | **NOT VERIFIED**; credentials/addresses absent, adapters tested with mocks              |
| Live Cloudflare challenge                           | **NOT VERIFIED**; no real keys; official-protocol and widget behavior tested with mocks |
| Local shared Redis / multi-process atomicity        | **VERIFIED locally** with Redis 8.0.2, isolated loopback DB 15                          |
| Managed production Redis / durable restart behavior | **NOT VERIFIED**; service/durability configuration absent                               |
| Malware scanning or PDF structural validation       | **NOT ENABLED / NOT CLAIMED**; uploads hard-disabled and rejected                       |
| Real owner social destinations                      | **NOT VERIFIED / not supplied**; links stay hidden                                      |
| Public domain, HTTPS, DNS and hosting deployment    | **NOT VERIFIED / not performed**                                                        |

## Photograph

Actual uploaded source: `/home/user/uploads/MyPortfolio.png`, 864 × 1216, 885,246 bytes. Public optimized derivative: `public/images/tohid-pourjalali-profile.webp`, same dimensions, 33,270 bytes. Converted using Sharp quality 92 with no identity/facial edits. Original XMP fields are absent from the derivative; Sharp/Pillow metadata checks confirmed no EXIF/XMP/ICC profile. Compression RGB RMS error was approximately 1.01/0.98/1.13 out of 255. The original remains in uploads, not in public.

Browser cases confirmed the image loads, has nonzero intrinsic dimensions, uses the exact optimized filename, has meaningful alternative text, and uses `cover` / `50% 22%` framing at every required width. Geometry checks confirm the selected source face/hair bounds remain within the crop. Desktop/mobile screenshots were also manually viewed. The image was not generated or substituted.

## Responsive checks

| Width  | Light/dark geometry | Image loading/framing | Overflow | Form fields                  |
| ------ | ------------------- | --------------------- | -------- | ---------------------------- |
| 320px  | PASS                | PASS                  | None     | Within viewport, >=44px high |
| 375px  | PASS                | PASS                  | None     | PASS                         |
| 430px  | PASS                | PASS                  | None     | PASS                         |
| 768px  | PASS                | PASS                  | None     | PASS                         |
| 1024px | PASS                | PASS                  | None     | PASS                         |
| 1280px | PASS                | PASS                  | None     | PASS                         |
| 1440px | PASS                | PASS                  | None     | PASS                         |

Saved current screenshots: `docs/desktop-light.png`, `desktop-dark.png`, `mobile-light.png`, `hero-portrait.png`, `mobile-hero-portrait.png`. These are Chromium emulations, not physical-device Safari/Firefox tests. No full manual screen-reader certification was performed.

## Rate limiting — real shared storage, not a limiter mock

The integration suite ran against isolated Redis DB 15 and exercised the **actual production Lua script and native Redis adapter**:

1. First IP attempt allowed, second distinct message within 600 seconds rejected with meaningful Retry-After.
2. After-window acceptance while preserving rolling daily history.
3. Fifth daily attempt accepted; sixth rejected after short cooldown.
4. Recent attempts still count regardless of midnight; events older than rolling 24h expire.
5. Configured daily limit of three enforced.
6. Independent IP identities get independent short-window quotas.
7. Spoofed untrusted forwarding headers cannot change a trusted canonical identity.
8. **24 simultaneous same-IP reservations produce exactly one success**.
9. **Two independent Node processes**, each making ten simultaneous requests to the shared Redis store, produce **exactly one total reservation**.
10. Global rolling cap stops different IPs and emails.
11. Global and per-email daily caps remain after short windows pass.
12. Duplicate suppression is atomic and does not consume another send allowance.
13. Separate pre-verification request throttle blocks repeated abuse without consuming send quotas.
14. Actual handler plus real Redis allows one mocked-provider acknowledgment, then rate-limits the second attempt.
15. Ten concurrent handler submissions call the mocked provider **exactly once**.
16. Provider failure retains the reservation/cooldown; no retry bypass.
17. A real refused Redis connection returns 503 and causes **zero provider calls**.

Boundary tests seed timestamped events into real Redis rather than waiting an actual ten minutes/24 hours. Lua reads Redis TIME, not a user-provided timestamp. The test Redis has persistence disabled by design and is not used by the normal preview or represented as managed production infrastructure. Production must use managed durability or AOF/replication, noeviction, a stable hashing key and the same shared DB for every app instance. Network partitions, Redis failover/data-loss behavior and a public multi-region deployment were not reproduced.

## Unit, API, provider and CAPTCHA tests

- Zod trims whitespace and rejects invalid emails, lengths, subject values, CRLF/header injection, NUL, unknown keys, honeypot and invalid form age.
- Safe Origin/type/stream-size parsing, malformed JSON, exact HTTPS origin configuration in production and missing/malformed shared storage.
- Canonical IPv6 and IPv4-mapped normalization, refusal of spoofable comma chains, keyed hashing, missing production IP/header/hash-secret failure, safe numeric bounds and configurable daily limit.
- Atomic REST command envelope/result contract; command timeouts fail closed.
- SMTP and Resend fixed sender, validated Reply-To, text-only envelope, missing configuration, provider rejection, missing acknowledgment, network failure and SMTP recipient rejection/transport cleanup.
- Optional Turnstile config; mixed keys fail closed; missing/invalid/expired/reused/wrong-host/wrong-action/stale/malformed challenge responses reject; verification-service failure prevents sending; secret sent only to the official siteverify endpoint.
- Unit tests mock provider/Cloudflare/REST network responses explicitly. No email has actually been sent and no real CAPTCHA token has been verified.
- Real running HTTP handler also tested for invalid methods, invalid input, wrong media type, foreign Origin, oversized JSON and explicit multipart rejection.

## Configured-widget browser suite

Built an isolated output directory with a **synthetic public-key fixture**, started it on port 3002, and intercepted only the official challenge script URL with an explicit test widget. The application implementation itself does not use that mock.

Three tests passed: verification gates submission and supplies the token; failure and success reset the challenge; expiry clears permission to submit; script outage displays an honest error and cannot bypass the gate. These are combined into three test cases. The fixture server/output were stopped/removed afterward, and the normal preview has no CAPTCHA key configured. This verifies client behavior/CSP integration, not real Cloudflare account/hostname activation.

## File upload policy tests — rejection only

No upload feature is exposed. Tested multipart fixtures: clean-looking PDF, invalid signature, renamed EXE signature, HTML, SVG, ZIP, corrupted PDF, suspicious PDF markers, harmless EICAR string, MIME mismatch and >5MB PDF. Tested JSON attachment/file-field bypass attempts. **Every file was rejected before application parsing, quarantine, storage, scanning or email**; provider/store/scanner requests were not made for these requests.

No real malware was used. The EICAR fixture is a standard harmless antivirus test string, and it was **not scanned**. Valid-PDF acceptance, antivirus-positive classification, quarantine, temporary-storage outage and cleanup are **inapplicable**, not passed, while uploads are hard-disabled. There is no scanner installed and no mechanism to silently forward unscanned bytes. Existing text-only form operation remains unaffected.

## Social-link tests

No actual profile URL was found or invented. The normal browser tests confirm links are absent. Unit tests use synthetic fixture URLs to verify profile-shaped HTTPS validation, rejection of repository/company/unrelated/tracking/credential-bearing URLs, exact hrefs, accessible link names, `_blank` with `noopener noreferrer`, and empty rendering for missing links. The reusable component is in both Home and Contact. Account existence/ownership and live destination checks cannot be performed until exact owner-verified URLs are supplied.

## Preserved browser behavior

Exactly four sections, original verified professional copy and MSc date, all nav labels, native hashes/history, active tracking, mobile dismissal/Escape/focus, default light independent of OS dark, persistent explicit themes, skip link and validation associations, reduced motion, loading/duplicate UI locking, error/success states, real unconfigured-email state and retained message, explicit no-upload note, server-driven UI cooldown. Four complete-page axe audits reported zero violations. SEO remains domain-aware: no fake canonical or profile links, indexing disabled until a real domain is configured.

## Commands executed

Repository inspection (`ls`, `find`, `git status`, `git diff`, file reads/searches), Sharp conversion and metadata inspection, `npm install redis`, local Redis package installation, isolated `redis-server`, `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run test:security`, `npm run check`, normal and isolated `npm run build`, `npm run start`, `npm test`, `npm run test:turnstile`, `npm run format:check`, `npm audit --audit-level=moderate`, screenshot and metadata scripts, Git commit and updated source packaging.

Initial TypeScript generic errors in the Redis adapter and SSR test harness were fixed before final passing checks. React Hook Form watch was replaced with useWatch to remove the compiler warning. All totals above reflect actual final passing executions, not planned or skipped checks.

## External activation still required

Production destination/sender/provider credentials; actual managed Redis endpoint/auth/durability; stable private hashing secret; deployment-specific trusted IP header and exact HTTPS origin; real Turnstile keys and hostname; actual public domain/TLS/hosting; verified LinkedIn/GitHub profiles. These are not supplied or guessed. Attachments remain disabled until an independently audited validation/quarantine/antivirus pipeline exists.
