# Implementation record

> Historical record of the initial build. The portrait and limiter decisions below are superseded by [SECURITY-UPDATE.md](SECURITY-UPDATE.md), README.md and QA.md. There is now an actual owner portrait and NO memory rate-limit fallback.

## Phase 0: inspection

The `/home/user` workspace was empty. There was no package manager lockfile, source, route, environment file, font, asset, or existing functionality to preserve. Initialized `portfolio/` with npm, Next.js App Router, strict TypeScript, Tailwind v4, shadcn-style owned UI primitives (Radix Slot/CVA), Lucide, Motion, React Hook Form, Zod, and local Geist fonts from the `geist` package. No connected Drive content was needed; all profile facts were supplied in the specification.

## References reviewed

Fetched the supplied Nathan Segar, Adham Dannaway, Brittany Chiang, Framer portfolio examples, and UI Discovery portfolio pages. Used high-level principles: quick identity recognition, readable content hierarchy, restrained navigation, consistent groupings, and generous spacing. No reference assets or text were reused. Layout, portrait placeholder and technical annotations were independently authored. No external imagery is required.

## Phases 1–6: decisions

- Server-rendered section content; client boundaries limited to navigation/theme, Motion wrappers, and the contact form.
- Four semantic primary sections; education, professional background, perspective and interests remain under About.
- Light default independent of OS preference. A small early bootstrap restores only an explicit saved dark selection. All font files self-hosted by Next.
- Browser-native anchors preserve hashes/history, with scroll-aware active state. Nonmodal mobile disclosure supports Escape, outside dismissal and normal keyboard flow.
- Email adapter supports authenticated, TLS SMTP and Resend. Text-only messages, server-owned sender, validated Reply-To. Success requires provider acknowledgment, not merely the form HTTP request succeeding. Provider acceptance is not a guarantee of final inbox delivery.
- Request bytes are capped while streaming, not just by a spoofable Content-Length. Same-origin POST only, strict Zod schema, timing/honeypot checks, hash-only limiter keys, atomic Redis operations, 60-second duplicate suppression, 5 attempts per 15 minutes per trusted client bucket.
- Production fails closed for configured email without a shared rate limiter unless a single-process operator explicitly opts into memory storage. Missing email settings always produce a safe `NOT_CONFIGURED` response, never a simulated success.
- No invented domain: canonical/sitemap entries absent and crawling disabled until a real site URL is configured.
- CSP is a compatibility baseline and allows Next inline hydration; not represented as a strict nonce-based CSP. No frame restriction is sent because the Arena live preview is embedded. Operators can add frame-ancestors on their own domain.

## Phases 7–8

See `QA.md` for executed commands, actual results and external limitations; see README for run, deployment and configuration steps.
