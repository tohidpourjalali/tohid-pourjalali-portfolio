export type TurnstileConfig =
  { enabled: false } | { enabled: true; secret: string };
export class BotVerificationError extends Error {}
export function getTurnstileConfig(): TurnstileConfig {
  const site = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!site && !secret) return { enabled: false };
  if (!site || !secret)
    throw new Error('Incomplete verification configuration');
  return { enabled: true, secret };
}
export async function verifyTurnstile(
  token: string | undefined,
  expectedHostname: string,
  ip: string | undefined,
  config: TurnstileConfig,
): Promise<void> {
  if (!config.enabled) return;
  if (!token) throw new BotVerificationError('Missing verification');
  const form = new URLSearchParams({ secret: config.secret, response: token });
  if (ip) form.set('remoteip', ip);
  const response = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    },
  );
  if (!response.ok) throw new Error('Verification unavailable');
  const data = await response.json();
  // Cloudflare rejects reused/expired tokens; also bind acknowledgment to this hostname and action.
  const age =
    typeof data.challenge_ts === 'string'
      ? Date.now() - Date.parse(data.challenge_ts)
      : NaN;
  if (
    data.success !== true ||
    data.hostname !== expectedHostname ||
    data.action !== 'contact' ||
    !Number.isFinite(age) ||
    age < -30000 ||
    age > 300000
  )
    throw new BotVerificationError('Verification rejected');
}
