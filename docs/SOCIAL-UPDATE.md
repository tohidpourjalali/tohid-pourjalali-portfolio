# Owner-confirmed social profiles

## Change

The owner supplied `https://github.com/tohidpourjalali` and `http://linkedin.com/in/tohidpourjalali`. Integrated the same LinkedIn profile using HTTPS: `https://linkedin.com/in/tohidpourjalali`. No username, owner identity, destination account, or redirect service was invented.

Updated `config/social-links.ts` with these confirmed defaults and optional public environment overrides; `.env.example` contains the same public profile values. Added lightweight local SVG GitHub/LinkedIn marks in `components/ui/social-icons.tsx`, replacing generic code/briefcase icons in the existing shared social component. Both Home and Contact use that component. No new section, dependency, external asset fetch, or redesign.

Links have visible English labels, accessible new-tab descriptions, target `_blank`, rel `noopener noreferrer`, theme-aware inherited colors and at least 44px tap heights. Invalid configured profile overrides are not shown. Actual third-party login/availability was not independently verified; the owner provided the profiles.

## Executed checks

- `npm run check`: strict TypeScript, ESLint, **37 unit/API tests**, production build — passed.
- `npm test`: **33 browser/HTTP tests passed**, including both profile URLs/icons in Home/Contact, secure attributes, dark/mobile behavior and four axe audits with zero violations.
- Formatting check passed. Previous Redis/Turnstile implementations are unchanged and their specialized suites were not rerun for this change.

## Email form activation (unchanged)

A visitor only needs a modern browser, internet access, and the required name/email/subject/message. No website account, mail app or SMTP account is needed. Bot verification is additionally required only when enabled. Attachments remain disabled.

The operator must still configure destination/sender, SMTP or API credentials, a suitable Next.js host/HTTPS origin, shared Redis, a stable private hashing key and trusted ingress identity. Turnstile keys are recommended before public launch. These private credentials belong in server environment settings, never client code or chat. The normal preview still returns an honest unconfigured-email error; social-link activation does not activate email delivery.
