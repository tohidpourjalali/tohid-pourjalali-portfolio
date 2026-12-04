import { z } from 'zod';
export const subjects = [
  'Professional Opportunity',
  'Academic Collaboration',
  'Engineering Discussion',
  'General Inquiry',
  'Other',
] as const;
const headerSafe = (v: string) => !/[\r\n\u0000]/.test(v);
export const contactSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Please enter at least 2 characters.')
      .max(100, 'Please use no more than 100 characters.')
      .refine(headerSafe, 'Please enter your name on one line.'),
    email: z
      .string()
      .trim()
      .max(254, 'Please use no more than 254 characters.')
      .email('Please enter a valid email address.')
      .refine(headerSafe, 'Please enter a valid email address.'),
    subject: z.enum(subjects, { error: 'Please choose a subject.' }),
    message: z
      .string()
      .trim()
      .min(20, 'Please write at least 20 characters.')
      .max(5000, 'Please use no more than 5,000 characters.')
      .refine(
        (v) => !v.includes('\u0000'),
        'Please remove invalid characters.',
      ),
    website: z.string().max(0, 'Please leave this field empty.'),
    startedAt: z.number().int().positive(),
    turnstileToken: z
      .string()
      .max(2048, 'Please repeat bot verification.')
      .optional(),
  })
  .strict();
export type ContactData = z.infer<typeof contactSchema>;
export type ContactCode =
  | 'SENT'
  | 'INVALID_INPUT'
  | 'FORBIDDEN'
  | 'TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'RATE_LIMITED'
  | 'DUPLICATE'
  | 'NOT_CONFIGURED'
  | 'DELIVERY_FAILED'
  | 'UNAVAILABLE'
  | 'BOT_VERIFICATION_FAILED'
  | 'ATTACHMENTS_DISABLED';
export type ContactResponse = {
  success: boolean;
  message: string;
  code: ContactCode;
  errors?: Record<string, string[]>;
  retryAfter?: number;
};
