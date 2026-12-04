import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
// A stable keyed hash prevents storing clear IPs/emails or reversible unsalted hashes in Redis.
export function keyedDigest(value: string) {
  const secret = process.env.CONTACT_HASH_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('Contact hashing secret is required');
  return createHmac('sha256', secret).update(value).digest('hex');
}
export function normalizeIp(value: string): string | undefined {
  const trimmed = value.trim();
  if (!isIP(trimmed) || trimmed.includes('%')) return undefined;
  if (isIP(trimmed) === 4) return trimmed;
  const canonical = new URL(`http://[${trimmed}]/`).hostname
    .slice(1, -1)
    .toLowerCase();
  // Normalize IPv4-mapped addresses to the same identity as their IPv4 representation.
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(canonical);
  if (mapped) {
    const a = parseInt(mapped[1], 16),
      b = parseInt(mapped[2], 16);
    return `${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`;
  }
  return canonical;
}
export function clientIdentity(headers: Headers): { key: string; ip?: string } {
  const header = process.env.CONTACT_TRUSTED_IP_HEADER?.toLowerCase();
  const production = process.env.NODE_ENV === 'production';
  if (!header) {
    if (production)
      throw new Error('Trusted ingress IP configuration is required');
    return { key: keyedDigest('unidentified-local-development') };
  }
  // This must be one dedicated header OVERWRITTEN by your ingress, not an unverified forwarding chain.
  const raw = headers.get(header);
  const ip = raw && raw.length <= 64 ? normalizeIp(raw) : undefined;
  if (!ip) throw new Error('Verified client IP is unavailable');
  return { key: keyedDigest(ip), ip };
}
export function clientKey(headers: Headers) {
  return clientIdentity(headers).key;
}
