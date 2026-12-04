export { clientKey, clientIdentity } from './identity';
export { guardSubmission, guardRequest } from './rate-limit';
export function originAllowed(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      origin !== parsed.origin
    )
      return false;
    if (process.env.CONTACT_ALLOWED_ORIGIN) {
      const allowed = new URL(process.env.CONTACT_ALLOWED_ORIGIN);
      if (
        process.env.NODE_ENV === 'production' &&
        allowed.protocol !== 'https:'
      )
        return false;
      return origin === allowed.origin;
    }
    return parsed.host === request.headers.get('host');
  } catch {
    return false;
  }
}
export async function readLimitedJson(request: Request): Promise<unknown> {
  const limit = 12000;
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > limit))
    throw new RangeError('Body too large');
  if (!request.body) throw new SyntaxError('Missing body');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new RangeError('Body too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
