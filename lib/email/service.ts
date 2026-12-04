import nodemailer from 'nodemailer';
import { z } from 'zod';
import type { ContactData } from '@/lib/validation/contact';
const email = z
  .string()
  .email()
  .refine((v) => !/[\r\n]/.test(v));
export class EmailConfigurationError extends Error {}
export type EmailConfig = { to: string; from: string } & (
  | {
      provider: 'smtp';
      host: string;
      port: number;
      user: string;
      password: string;
      secure: boolean;
    }
  | { provider: 'resend'; key: string }
);
export function getEmailConfig(): EmailConfig {
  const to = email.safeParse(process.env.CONTACT_TO_EMAIL);
  const from = email.safeParse(process.env.CONTACT_FROM_EMAIL);
  if (!to.success || !from.success)
    throw new EmailConfigurationError('Email addresses not configured');
  const base = { to: to.data, from: from.data };
  if (process.env.EMAIL_PROVIDER === 'smtp') {
    const port = Number(process.env.SMTP_PORT || 587);
    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASSWORD ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    )
      throw new EmailConfigurationError('SMTP not configured');
    return {
      ...base,
      provider: 'smtp',
      host: process.env.SMTP_HOST,
      port,
      user: process.env.SMTP_USER,
      password: process.env.SMTP_PASSWORD,
      secure: process.env.SMTP_SECURE === 'true',
    };
  }
  if (process.env.EMAIL_PROVIDER === 'resend' && process.env.EMAIL_API_KEY)
    return { ...base, provider: 'resend', key: process.env.EMAIL_API_KEY };
  throw new EmailConfigurationError('Provider not configured');
}
export async function sendContactEmail(
  data: ContactData,
  config: EmailConfig,
): Promise<void> {
  const subject = `[Portfolio] ${data.subject}`;
  // Text-only, with a server-owned From address. Visitor content never becomes a header.
  const text = `Name: ${data.name}\nEmail: ${data.email}\nSubject: ${data.subject}\n\n${data.message}`;
  if (config.provider === 'smtp') {
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      auth: { user: config.user, pass: config.password },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    try {
      const result = await transport.sendMail({
        from: config.from,
        to: config.to,
        replyTo: data.email,
        subject,
        text,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      if (
        !result.accepted?.some(
          (recipient: string | { address: string }) =>
            (typeof recipient === 'string'
              ? recipient
              : recipient.address
            ).toLowerCase() === config.to.toLowerCase(),
        )
      )
        throw new Error('Recipient not accepted');
    } finally {
      transport.close();
    }
    return;
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.from,
      to: [config.to],
      reply_to: data.email,
      subject,
      text,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Provider rejected message');
  const result = await response.json();
  if (typeof result.id !== 'string' || !result.id)
    throw new Error('Provider did not acknowledge message');
}
