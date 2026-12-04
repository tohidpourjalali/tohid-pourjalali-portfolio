# Troubleshooting profile navigation and contact delivery

## Social links

The exact owner-supplied GitHub and LinkedIn URLs were retrieved successfully during diagnosis. Browser click tests also confirmed each anchor opens the correct URL in a new tab with `window.opener === null` in an ordinary browsing context. Destination navigation is intercepted with a local fixture in automated click tests; external page retrieval was checked separately. No unrelated profile details were added to the portfolio.

A separate browser test reproduced the reported symptom in `<iframe sandbox="allow-scripts">`: Chromium blocks `target="_blank"` because the parent has not granted `allow-popups`. This is a reproducible preview restriction, not proof of the precise settings in every user's browser. A page cannot safely grant itself permissions denied by its parent. Do not remove noopener/noreferrer, weaken CSP, embed GitHub/LinkedIn inside the portfolio, or replace real profile URLs with redirects.

Use the preview's Open in new tab / standalone mode, or paste the address in a normal browser tab:

- https://github.com/tohidpourjalali
- https://linkedin.com/in/tohidpourjalali

Per the owner’s latest request, the site displays only native direct profile links on each icon and name, with no Copy link controls or address inputs in any context. External links open a new tab. The page cannot override popup restrictions imposed by an embedding parent. Network restrictions, destination login prompts and third-party downtime remain outside this site's control.

## Meaning of the email error

`Message delivery is not configured yet...` is the API's intentional HTTP 503 / `NOT_CONFIGURED` response. It is unrelated to the profile links. In this workspace, there is only `.env.example`; no actual email provider/destination/sender environment settings are present. A sample file is documentation, not active configuration. The server cannot infer the owner's destination or manufacture valid credentials.

Do not hide this error behind fake success, disable rate limiting, or expose a provider key in browser JavaScript.

## Configure locally

1. Run `cp .env.example .env.local` if no private local env file exists. Do not overwrite an existing file containing secrets.
2. Choose one supported delivery method. The following is a **template**, not functioning credentials:

```dotenv
# Option A: Resend; replace every placeholder with a real authorized value.
EMAIL_PROVIDER=resend
CONTACT_TO_EMAIL=REPLACE_WITH_YOUR_RECEIVING_ADDRESS
CONTACT_FROM_EMAIL=REPLACE_WITH_PROVIDER_AUTHORIZED_SENDER
EMAIL_API_KEY=REPLACE_WITH_PRIVATE_PROVIDER_KEY
```

Alternatively:

```dotenv
# Option B: authenticated SMTP.
EMAIL_PROVIDER=smtp
CONTACT_TO_EMAIL=REPLACE_WITH_YOUR_RECEIVING_ADDRESS
CONTACT_FROM_EMAIL=REPLACE_WITH_PROVIDER_AUTHORIZED_SENDER
SMTP_HOST=REPLACE_WITH_SMTP_HOST
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=REPLACE_WITH_SMTP_USERNAME
SMTP_PASSWORD=REPLACE_WITH_PRIVATE_SMTP_CREDENTIAL
```

Port 587 uses mandatory STARTTLS. For an implicit-TLS SMTP provider, use its supported port (typically 465) with `SMTP_SECURE=true`. Use the provider's authorized SMTP credential, not an ordinary password unless the provider explicitly supports it.

3. Configure the required abuse-protection infrastructure too:
   - `REDIS_URL`, **or** `RATE_LIMIT_REDIS_URL` plus `RATE_LIMIT_REDIS_TOKEN`.
   - A stable `CONTACT_HASH_SECRET` of at least 32 characters. Generate it locally with `openssl rand -hex 32`; do not put the output in chat, logs or Git.
   - `CONTACT_TRUSTED_IP_HEADER`: the single canonical IP header that your verified ingress overwrites. Do not blindly trust a client-supplied forwarding header.
   - `CONTACT_ALLOWED_ORIGIN`: exact real public HTTPS origin, no path or trailing slash. For local development, the handler can instead use same-Host checks with this unset; the production-readiness checker will still flag it as missing.
   - Optional/recommended Turnstile: both public build-time site key and private server secret, or neither. Partial configuration fails closed.
4. Run `npm run contact:check`. This operator-only script loads actual Next env files and lists missing **names** or generic validation issues. It never prints secret values or sends a test email. Exit 1 is expected until required configuration is present. A clean check confirms configuration only, not network access, proxy trust or delivery.
5. Restart `npm run dev`, or run `npm run build` followed by `npm run start`. The application process does not acquire env-file changes merely because the file was edited.
6. Send a real controlled message after setup. Confirm the provider's acknowledgment, receiving inbox, spam folder and Reply-To behavior. Missing sender authorization or blocked SMTP egress may cause a delivery failure even after configuration is complete.

## Hosted production

Put private variables in the deployment's server environment/secret manager, not in source code or a public NEXT_PUBLIC variable. Configure the actual HTTPS domain and verified ingress identity. Rebuild/redeploy after changing public settings; restart/redeploy to activate private runtime settings. Keep preview/production origins, provider credentials and Redis databases appropriately isolated. Consult README for the complete rate-limit/durability requirements.

Actual inbox delivery remains unverified until real credentials and a destination are provided securely. The current code intentionally continues to return NOT_CONFIGURED rather than pretend delivery is working.

## Tests executed for this fix

- 39 unit/API tests passed, including diagnostic completeness and no-secret/no-network behavior.
- 35 Chromium/browser tests passed, including actual anchor clicks/new-tab destinations, noopener, direct new-tab navigation and absence of copy controls in embedded mode.
- Strict TypeScript, lint and production build passed; formatting was checked.
- `npm run contact:check` ran and exited 1 as expected, identifying absent delivery/security settings without revealing values.
- Prior specialized Redis/Turnstile suites were not rerun: sending/limiting/verification implementations are unchanged.
