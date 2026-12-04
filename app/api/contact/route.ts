import { NextResponse } from 'next/server';
import {
  contactSchema,
  type ContactResponse,
  type ContactCode,
} from '@/lib/validation/contact';
import {
  clientIdentity,
  guardSubmission,
  guardRequest,
  originAllowed,
  readLimitedJson,
} from '@/lib/security/abuse';
import {
  BotVerificationError,
  getTurnstileConfig,
  verifyTurnstile,
} from '@/lib/security/turnstile';
import { getEmailConfig, sendContactEmail } from '@/lib/email/service';
export const runtime = 'nodejs';
export const maxDuration = 30;
const reply = (
  status: number,
  code: ContactCode,
  message: string,
  retryAfter?: number,
) =>
  NextResponse.json<ContactResponse>(
    {
      success: code === 'SENT',
      code,
      message,
      ...(retryAfter ? { retryAfter } : {}),
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    },
  );
const unavailable = () =>
  reply(
    503,
    'UNAVAILABLE',
    'We are temporarily unable to process your request. Please try again later.',
  );
const rate = (retry: number) =>
  reply(
    429,
    'RATE_LIMITED',
    'You have reached the message limit. Please try again later.',
    Math.max(1, retry),
  );
export async function POST(request: Request) {
  if (!originAllowed(request))
    return reply(
      403,
      'FORBIDDEN',
      'This request is not allowed. Please use the contact form on this website.',
    );
  const type = request.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase();
  if (type !== 'application/json')
    return type?.startsWith('multipart/') ||
      ['application/pdf', 'application/octet-stream'].includes(type || '')
      ? reply(
          415,
          'ATTACHMENTS_DISABLED',
          'Attachments are currently unavailable. Please send a text-only message.',
        )
      : reply(
          415,
          'UNSUPPORTED_MEDIA_TYPE',
          'Please submit your message as JSON.',
        );
  let body: unknown;
  try {
    body = await readLimitedJson(request);
  } catch (error) {
    return error instanceof RangeError
      ? reply(
          413,
          'TOO_LARGE',
          'Your message is too large. Please shorten it and try again.',
        )
      : reply(
          400,
          'INVALID_INPUT',
          'We could not read your message. Please check the form and try again.',
        );
  }
  if (
    body &&
    typeof body === 'object' &&
    ['attachment', 'attachments', 'file', 'files'].some((key) => key in body)
  )
    return reply(
      400,
      'ATTACHMENTS_DISABLED',
      'Attachments are currently unavailable. Please send a text-only message.',
    );
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success)
    return reply(
      400,
      'INVALID_INPUT',
      'Please check the form fields and try again.',
    );
  const data = parsed.data;
  const elapsed = Date.now() - data.startedAt;
  if (elapsed < 2000 || elapsed > 86400000)
    return reply(
      400,
      'INVALID_INPUT',
      'Please take a moment to review your message, or reload the page if it has been open for a day.',
    );
  let captcha;
  try {
    captcha = getTurnstileConfig();
  } catch {
    return unavailable();
  }
  if (captcha.enabled && !data.turnstileToken)
    return reply(
      403,
      'BOT_VERIFICATION_FAILED',
      'Please complete bot verification and try again.',
    );
  let emailConfig;
  try {
    emailConfig = getEmailConfig();
  } catch {
    return reply(
      503,
      'NOT_CONFIGURED',
      'Message delivery is not configured yet. Please try again once the contact service is available.',
    );
  }
  let identity;
  try {
    identity = clientIdentity(request.headers);
    const result = await guardRequest(identity.key);
    if (result.status !== 'ok') return rate(result.retryAfter);
  } catch {
    return unavailable();
  }
  try {
    const hostname = new URL(
      process.env.CONTACT_ALLOWED_ORIGIN || request.headers.get('origin')!,
    ).hostname;
    await verifyTurnstile(data.turnstileToken, hostname, identity.ip, captcha);
  } catch (error) {
    return error instanceof BotVerificationError
      ? reply(
          403,
          'BOT_VERIFICATION_FAILED',
          'Bot verification failed. Please complete verification again.',
        )
      : unavailable();
  }
  try {
    const result = await guardSubmission(identity.key, data);
    if (result.status === 'rate') return rate(result.retryAfter);
    if (result.status === 'duplicate')
      return reply(
        409,
        'DUPLICATE',
        'This message was submitted recently. Please wait before trying again.',
        result.retryAfter,
      );
  } catch {
    return unavailable();
  }
  // Atomic reservation is immediately before the provider call. Failed/uncertain sends retain the quota.
  try {
    await sendContactEmail(data, emailConfig);
  } catch {
    return reply(
      502,
      'DELIVERY_FAILED',
      'We could not send your message. Please try again later.',
    );
  }
  return reply(200, 'SENT', 'Your message has been sent successfully.');
}
