'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowUpRight,
  LoaderCircle,
  CheckCircle2,
  CircleAlert,
  LockKeyhole,
} from 'lucide-react';
import {
  contactSchema,
  subjects,
  type ContactData,
  type ContactResponse,
} from '@/lib/validation/contact';
import { Button } from '@/components/ui/button';
import { Turnstile } from './turnstile';
export function ContactForm() {
  const [result, setResult] = useState<ContactResponse | null>(null);
  const locked = useRef(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [verificationReset, setVerificationReset] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const form = useForm<ContactData>({
    resolver: zodResolver(contactSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      message: '',
      website: '',
      startedAt: 1,
      turnstileToken: '',
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = form;
  const { setValue, control } = form;
  const token = useWatch({ control, name: 'turnstileToken' });
  const onToken = useCallback(
    (value: string) =>
      setValue('turnstileToken', value, { shouldValidate: true }),
    [setValue],
  );
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(
      () => setCooldown((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(interval);
  }, [cooldown]);
  useEffect(() => {
    setValue('startedAt', Date.now());
  }, [setValue]);
  async function submit(data: ContactData) {
    if (locked.current || cooldown > 0) return;
    if (siteKey && !data.turnstileToken) {
      setResult({
        success: false,
        code: 'BOT_VERIFICATION_FAILED',
        message: 'Please complete bot verification and try again.',
      });
      return;
    }
    locked.current = true;
    setResult(null);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(25000),
      });
      const value: ContactResponse = await response.json();
      if (
        [429, 409].includes(response.status) &&
        typeof value.retryAfter === 'number' &&
        Number.isFinite(value.retryAfter)
      )
        setCooldown(Math.min(604800, Math.max(1, Math.ceil(value.retryAfter))));
      if (value.success && value.code === 'SENT' && response.ok) {
        setResult(value);
        form.reset({
          name: '',
          email: '',
          message: '',
          website: '',
          startedAt: Date.now(),
        });
      } else
        setResult({
          success: false,
          code: value.code || 'DELIVERY_FAILED',
          message:
            value.message ||
            'We could not send your message. Please try again later.',
        });
    } catch {
      setResult({
        success: false,
        code: 'UNAVAILABLE',
        message:
          'We could not reach the message service. Please try again later.',
      });
    } finally {
      locked.current = false;
      if (siteKey) {
        onToken('');
        setVerificationReset((value) => value + 1);
      }
    }
  }
  const fieldError = (name: keyof ContactData) =>
    errors[name] ? (
      <p className="field-error" id={`${name}-error`}>
        {errors[name]?.message}
      </p>
    ) : null;
  return (
    <form
      className="contact-form card"
      onSubmit={(event) => {
        void handleSubmit(submit)(event);
      }}
      noValidate
      aria-label="Contact form"
      aria-busy={isSubmitting}
    >
      <div className="form-title">
        <h3>Send a message</h3>
        <span className="mono">ALL FIELDS REQUIRED</span>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            autoComplete="name"
            placeholder="Your full name"
            maxLength={100}
            required
            {...register('name')}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {fieldError('name')}
        </div>
        <div className="field">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={254}
            required
            {...register('email')}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {fieldError('email')}
        </div>
      </div>
      <div className="field">
        <label htmlFor="subject">Subject</label>
        <select
          id="subject"
          defaultValue=""
          required
          {...register('subject')}
          aria-invalid={!!errors.subject}
          aria-describedby={errors.subject ? 'subject-error' : undefined}
        >
          <option value="" disabled>
            Select a subject
          </option>
          {subjects.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {fieldError('subject')}
      </div>
      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          rows={5}
          placeholder="Tell me a little about what you have in mind…"
          maxLength={5000}
          required
          {...register('message')}
          aria-invalid={!!errors.message}
          aria-describedby={`message-hint${errors.message ? ' message-error' : ''}`}
        />
        <p id="message-hint" className="field-hint">
          20–5,000 characters. A little context goes a long way.
        </p>
        {fieldError('message')}
      </div>
      <div className="honeypot" aria-hidden="true" hidden>
        <label htmlFor="website">Leave this field empty</label>
        <input
          id="website"
          tabIndex={-1}
          autoComplete="off"
          {...register('website')}
        />
      </div>
      <p className="attachment-policy">
        Attachments are currently unavailable. Please send a text-only message.
      </p>
      {siteKey && (
        <Turnstile
          siteKey={siteKey}
          onToken={onToken}
          resetKey={verificationReset}
        />
      )}
      {result && (
        <div
          className={`form-result ${result.success ? 'success' : 'error'}`}
          role={result.success ? 'status' : 'alert'}
        >
          {result.success ? (
            <CheckCircle2 size={18} />
          ) : (
            <CircleAlert size={18} />
          )}
          <span>{result.message}</span>
        </div>
      )}
      <Button
        type="submit"
        className="submit-button"
        disabled={
          !isValid || isSubmitting || cooldown > 0 || Boolean(siteKey && !token)
        }
      >
        {isSubmitting ? (
          <>
            Sending message
            <LoaderCircle className="spin" size={17} />
          </>
        ) : (
          <>
            Send Message
            <ArrowUpRight size={17} />
          </>
        )}
      </Button>
      {cooldown > 0 && (
        <p className="field-hint" role="status">
          Please wait {Math.ceil(cooldown / 60)} minute
          {Math.ceil(cooldown / 60) === 1 ? '' : 's'} before sending again.
        </p>
      )}
      <p className="form-security">
        <LockKeyhole size={12} /> Used only to respond. Processed by the
        configured email provider.
      </p>
    </form>
  );
}
