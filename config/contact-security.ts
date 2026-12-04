import { z } from 'zod';
const integer = (fallback: number, min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).default(fallback);
const schema = z.object({
  windowSeconds: integer(600, 600, 86400),
  maxPerWindow: integer(1, 1, 1),
  dailyLimit: integer(5, 3, 5),
  dailyWindowSeconds: integer(86400, 86400, 604800),
  globalWindowSeconds: integer(3600, 600, 86400),
  globalLimit: integer(20, 1, 1000),
  globalDailyLimit: integer(100, 1, 10000),
});
export type ContactLimits = z.infer<typeof schema>;
export function getContactLimits(): ContactLimits {
  return schema.parse({
    windowSeconds: process.env.CONTACT_RATE_LIMIT_WINDOW_SECONDS || undefined,
    maxPerWindow: process.env.CONTACT_RATE_LIMIT_MAX_PER_WINDOW || undefined,
    dailyLimit: process.env.CONTACT_DAILY_LIMIT || undefined,
    dailyWindowSeconds: process.env.CONTACT_DAILY_WINDOW_SECONDS || undefined,
    globalWindowSeconds: process.env.CONTACT_GLOBAL_WINDOW_SECONDS || undefined,
    globalLimit: process.env.CONTACT_GLOBAL_LIMIT || undefined,
    globalDailyLimit: process.env.CONTACT_GLOBAL_DAILY_LIMIT || undefined,
  });
}
// Attachments are deliberately unsupported: no parser, scanner, storage, or email attachment path exists.
export const attachmentPolicy = Object.freeze({
  enabled: false as const,
  message:
    'Attachments are currently unavailable. Please send a text-only message.',
});
