import { getEmailConfig } from './service';
import { getContactLimits } from '@/config/contact-security';
import { getTurnstileConfig } from '@/lib/security/turnstile';
export type ContactDiagnostics = {
  emailConfigured: boolean;
  missing: string[];
  issues: string[];
  notes: string[];
};
/** Operator-only configuration inspection. No network calls, credential values, or visitor data. */
export function contactDiagnostics(): ContactDiagnostics {
  const missing: string[] = [];
  const issues: string[] = [];
  const need = (key: string) => {
    if (!process.env[key]?.trim()) missing.push(key);
  };
  need('CONTACT_TO_EMAIL');
  need('CONTACT_FROM_EMAIL');
  need('EMAIL_PROVIDER');
  if (process.env.EMAIL_PROVIDER === 'resend') need('EMAIL_API_KEY');
  else if (process.env.EMAIL_PROVIDER === 'smtp')
    for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD']) need(key);
  else if (process.env.EMAIL_PROVIDER)
    issues.push('EMAIL_PROVIDER must be smtp or resend.');
  let emailConfigured = false;
  try {
    getEmailConfig();
    emailConfigured = true;
  } catch {
    issues.push(
      'Email configuration is missing or invalid; delivery is disabled.',
    );
  }
  if (process.env.REDIS_URL) {
    try {
      const url = new URL(process.env.REDIS_URL);
      if (!['redis:', 'rediss:'].includes(url.protocol) || !url.hostname)
        throw new Error();
    } catch {
      issues.push('REDIS_URL must be a valid redis:// or rediss:// endpoint.');
    }
  } else {
    need('RATE_LIMIT_REDIS_URL');
    need('RATE_LIMIT_REDIS_TOKEN');
    if (process.env.RATE_LIMIT_REDIS_URL) {
      try {
        if (new URL(process.env.RATE_LIMIT_REDIS_URL).protocol !== 'https:')
          throw new Error();
      } catch {
        issues.push('RATE_LIMIT_REDIS_URL must be a valid HTTPS endpoint.');
      }
    }
  }
  need('CONTACT_HASH_SECRET');
  if (
    process.env.CONTACT_HASH_SECRET &&
    process.env.CONTACT_HASH_SECRET.length < 32
  )
    issues.push('CONTACT_HASH_SECRET must contain at least 32 characters.');
  need('CONTACT_TRUSTED_IP_HEADER');
  need('CONTACT_ALLOWED_ORIGIN');
  if (process.env.CONTACT_ALLOWED_ORIGIN) {
    try {
      const url = new URL(process.env.CONTACT_ALLOWED_ORIGIN);
      if (
        url.protocol !== 'https:' ||
        url.origin !== process.env.CONTACT_ALLOWED_ORIGIN
      )
        throw new Error();
    } catch {
      issues.push(
        'CONTACT_ALLOWED_ORIGIN must be an exact public HTTPS origin without a path or trailing slash.',
      );
    }
  }
  try {
    getContactLimits();
  } catch {
    issues.push('One or more contact rate-limit settings are invalid.');
  }
  try {
    getTurnstileConfig();
  } catch {
    issues.push('Set both Turnstile keys, or leave both unset.');
  }
  return {
    emailConfigured,
    missing,
    issues,
    notes: [
      'Configuration inspection only: connectivity, proxy trust, authorized sender, and inbox delivery are not verified.',
      ...(!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
      !process.env.TURNSTILE_SECRET_KEY
        ? ['Turnstile is disabled; enable both keys before public launch.']
        : []),
    ],
  };
}
