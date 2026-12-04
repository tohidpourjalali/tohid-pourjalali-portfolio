import { test, afterEach } from 'node:test';
import nodemailer from 'nodemailer';
import assert from 'node:assert/strict';
import { contactSchema } from '../lib/validation/contact';
import {
  clientKey,
  originAllowed,
  readLimitedJson,
} from '../lib/security/abuse';
import { getEmailConfig, sendContactEmail } from '../lib/email/service';
import { POST } from '../app/api/contact/route';
import { normalizeIp, keyedDigest } from '../lib/security/identity';
import { getContactLimits } from '../config/contact-security';
import {
  getTurnstileConfig,
  verifyTurnstile,
  BotVerificationError,
} from '../lib/security/turnstile';
import { profileUrl } from '../config/social-links';
import { guardSubmission } from '../lib/security/rate-limit';
const originalEnv = { ...process.env };
const originalFetch = global.fetch;
afterEach(() => {
  process.env = { ...originalEnv };
  global.fetch = originalFetch;
});
const valid = () => ({
  name: 'Test Visitor',
  email: 'visitor@example.com',
  subject: 'General Inquiry' as const,
  message: 'This is a controlled automated test message.',
  website: '',
  startedAt: Date.now() - 5000,
});
const request = (data: unknown, extra: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      origin: 'http://localhost:3000',
      host: 'localhost:3000',
      'content-type': 'application/json',
      ...extra,
    },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  });
function configure() {
  for (const key of Object.keys(process.env))
    if (
      /^(CONTACT_|RATE_LIMIT_|REDIS_URL|TURNSTILE_|NEXT_PUBLIC_TURNSTILE)/.test(
        key,
      )
    )
      delete process.env[key];
  Object.assign(process.env, {
    EMAIL_PROVIDER: 'resend',
    EMAIL_API_KEY: 'test-not-a-real-key',
    CONTACT_FROM_EMAIL: 'sender@example.com',
    CONTACT_TO_EMAIL: 'owner@example.com',
    CONTACT_HASH_SECRET: 'unit-test-only-secret-at-least-32-characters',
    CONTACT_TRUSTED_IP_HEADER: 'x-test-client',
    RATE_LIMIT_REDIS_URL: 'https://redis.example',
    RATE_LIMIT_REDIS_TOKEN: 'test-redis-token',
  });
}
test('Zod trims whitespace and accepts the verified subject list', () => {
  const out = contactSchema.parse({
    ...valid(),
    name: '  Test Visitor  ',
    email: ' visitor@example.com ',
    message: '  A sufficiently detailed engineering message.  ',
  });
  assert.equal(out.name, 'Test Visitor');
  assert.equal(out.email, 'visitor@example.com');
  assert.equal(out.message, 'A sufficiently detailed engineering message.');
});
test('Zod rejects short, excessive, unknown, malformed, honeypot and header-injection input', () => {
  for (const patch of [
    { name: 'A' },
    { name: 'A'.repeat(101) },
    { email: 'not-email' },
    { email: 'a@example.com\r\nBcc: x@example.com' },
    { name: 'Test\nBcc: bad' },
    { message: 'short' },
    { message: 'x'.repeat(5001) },
    { subject: 'Unknown' },
    { website: 'spam' },
    { extra: true },
    { startedAt: 0 },
  ])
    assert.equal(
      contactSchema.safeParse({ ...valid(), ...patch }).success,
      false,
    );
});
test('Origin check rejects absent/cross-site/malformed origins and honors exact configuration', () => {
  assert.equal(originAllowed(request(valid())), true);
  assert.equal(
    originAllowed(request(valid(), { origin: 'https://attacker.example' })),
    false,
  );
  assert.equal(originAllowed(request(valid(), { origin: 'null' })), false);
  assert.equal(
    originAllowed(request(valid(), { origin: 'http://localhost:3000/' })),
    false,
  );
  process.env.CONTACT_ALLOWED_ORIGIN = 'https://portfolio.example';
  assert.equal(originAllowed(request(valid())), false);
  assert.equal(
    originAllowed(request(valid(), { origin: 'https://portfolio.example' })),
    true,
  );
});
test('Byte limiter rejects Content-Length abuse, streamed oversized data, and malformed JSON', async () => {
  await assert.rejects(
    readLimitedJson(request('x', { 'content-length': '13000' })),
    RangeError,
  );
  await assert.rejects(readLimitedJson(request('x'.repeat(12001))), RangeError);
  await assert.rejects(readLimitedJson(request('{broken')), SyntaxError);
});
test('SMTP configuration validates credentials and requires a valid server-owned sender', () => {
  configure();
  process.env.EMAIL_PROVIDER = 'smtp';
  assert.throws(getEmailConfig);
  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example',
    SMTP_PORT: '587',
    SMTP_USER: 'user',
    SMTP_PASSWORD: 'test-password',
    SMTP_SECURE: 'false',
  });
  const cfg = getEmailConfig();
  assert.equal(cfg.provider, 'smtp');
  process.env.CONTACT_FROM_EMAIL = 'unsafe\r\nBcc: bad@example.com';
  assert.throws(getEmailConfig);
});
test('Email adapter rejects provider success without an ID', async () => {
  configure();
  global.fetch = async () => Response.json({});
  await assert.rejects(sendContactEmail(valid(), getEmailConfig()));
});
test('SMTP adapter requires explicit recipient acceptance and closes transport (mock SMTP)', async () => {
  const { mock } = await import('node:test');
  configure();
  Object.assign(process.env, {
    EMAIL_PROVIDER: 'smtp',
    SMTP_HOST: 'smtp.example',
    SMTP_PORT: '587',
    SMTP_USER: 'test-user',
    SMTP_PASSWORD: 'test-password',
    SMTP_SECURE: 'false',
  });
  let accepted = true;
  let closed = 0;
  let envelope: Record<string, unknown> = {};
  const fake = {
    sendMail: async (options: Record<string, unknown>) => {
      envelope = options;
      return {
        accepted: accepted ? ['owner@example.com'] : [],
        rejected: accepted ? [] : ['owner@example.com'],
      };
    },
    close: () => {
      closed++;
    },
  };
  const create = mock.method(
    nodemailer,
    'createTransport',
    (() => fake) as unknown as typeof nodemailer.createTransport,
  );
  try {
    await sendContactEmail(valid(), getEmailConfig());
    assert.equal(envelope.from, 'sender@example.com');
    assert.equal(envelope.replyTo, 'visitor@example.com');
    assert.equal(envelope.disableFileAccess, true);
    assert.equal(envelope.disableUrlAccess, true);
    assert.equal(envelope.html, undefined);
    accepted = false;
    await assert.rejects(sendContactEmail(valid(), getEmailConfig()));
    assert.equal(closed, 2);
  } finally {
    create.mock.restore();
  }
});
test('IP identity ignores untrusted forwarding input and keyed hashes do not contain clear IPs', () => {
  configure();
  delete process.env.CONTACT_TRUSTED_IP_HEADER;
  Object.assign(process.env, { NODE_ENV: 'test' });
  assert.equal(
    clientKey(new Headers({ 'x-forwarded-for': '1.2.3.4' })),
    clientKey(new Headers({ 'x-forwarded-for': '5.6.7.8' })),
  );
  process.env.CONTACT_TRUSTED_IP_HEADER = 'x-test-client';
  assert.notEqual(
    clientKey(new Headers({ 'x-test-client': '192.0.2.1' })),
    clientKey(new Headers({ 'x-test-client': '192.0.2.2' })),
  );
  assert.equal(
    clientKey(new Headers({ 'x-test-client': '192.0.2.1' })),
    keyedDigest('192.0.2.1'),
  );
  assert.throws(() =>
    clientKey(new Headers({ 'x-test-client': '192.0.2.1, 203.0.113.1' })),
  );
  assert.equal(
    normalizeIp('2001:0db8:0:0:0:0:0:1'),
    normalizeIp('2001:db8::1'),
  );
  assert.equal(normalizeIp('::ffff:192.0.2.1'), '192.0.2.1');
  assert.equal(normalizeIp('garbage'), undefined);
});
test('Production refuses unknown IPs and missing/short hashing keys', () => {
  configure();
  Object.assign(process.env, { NODE_ENV: 'production' });
  delete process.env.CONTACT_TRUSTED_IP_HEADER;
  assert.throws(() => clientKey(new Headers()));
  delete process.env.CONTACT_HASH_SECRET;
  assert.throws(() => keyedDigest('test'));
  process.env.CONTACT_HASH_SECRET = 'short';
  assert.throws(() => keyedDigest('test'));
});
test('Rate-limit configuration enforces one-per-600s and daily range 3–5 with rolling 24h minimum', () => {
  configure();
  const limits = getContactLimits();
  assert.equal(limits.windowSeconds, 600);
  assert.equal(limits.dailyWindowSeconds, 86400);
  assert.equal(limits.dailyLimit, 5);
  assert.equal(limits.maxPerWindow, 1);
  for (const [key, value] of [
    ['CONTACT_DAILY_LIMIT', '2'],
    ['CONTACT_DAILY_LIMIT', '6'],
    ['CONTACT_RATE_LIMIT_WINDOW_SECONDS', '599'],
    ['CONTACT_RATE_LIMIT_MAX_PER_WINDOW', '2'],
    ['CONTACT_DAILY_WINDOW_SECONDS', '86399'],
  ]) {
    process.env[key] = value;
    assert.throws(getContactLimits);
    delete process.env[key];
  }
  process.env.CONTACT_DAILY_LIMIT = '3';
  assert.equal(getContactLimits().dailyLimit, 3);
});
test('Unconfigured email fails honestly without network access', async () => {
  configure();
  delete process.env.EMAIL_PROVIDER;
  let calls = 0;
  global.fetch = async () => {
    calls++;
    throw new Error('No network');
  };
  const response = await POST(request(valid()));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'NOT_CONFIGURED');
  assert.equal(calls, 0);
});
test('Contact API rejects malformed, oversized, header-injected, bot and invalid input', async () => {
  configure();
  for (const [req, status] of [
    [request(valid(), { origin: 'https://attacker.example' }), 403],
    [request(valid(), { 'content-type': 'text/plain' }), 415],
    [request('{broken'), 400],
    [request('x'.repeat(12001)), 413],
    [request({ ...valid(), email: 'bad' }), 400],
    [request({}), 400],
    [request({ ...valid(), message: 'x'.repeat(5001) }), 400],
    [request({ ...valid(), name: 'Test\r\nBcc: bad' }), 400],
    [request({ ...valid(), website: 'bot' }), 400],
    [request({ ...valid(), startedAt: Date.now() }), 400],
  ] as [Request, number][])
    assert.equal((await POST(req)).status, status);
});
test('Provider acknowledgment is required; correct From, Reply-To and text-only envelope', async () => {
  configure();
  let envelope: Record<string, unknown> = {};
  global.fetch = async (url, init) => {
    if (url === 'https://redis.example')
      return Response.json({ result: [0, 0] });
    assert.equal(url, 'https://api.resend.com/emails');
    envelope = JSON.parse(init?.body as string);
    return Response.json({ id: 'mock-ack' });
  };
  const response = await POST(
    request(
      {
        ...valid(),
        message: '<script>alert("text only")</script> remains plain text.',
      },
      { 'x-test-client': '192.0.2.1' },
    ),
  );
  assert.equal(response.status, 200);
  assert.equal(envelope.from, 'sender@example.com');
  assert.equal(envelope.reply_to, 'visitor@example.com');
  assert.equal(envelope.html, undefined);
  assert.equal(envelope.attachments, undefined);
});
test('Provider rejection, malformed acknowledgment and network failure never return success', async () => {
  configure();
  for (const failure of ['http', 'missing-id', 'network']) {
    global.fetch = async (url) => {
      if (url === 'https://redis.example')
        return Response.json({ result: [0, 0] });
      if (failure === 'network') throw new Error('Mock network');
      return Response.json(failure === 'missing-id' ? {} : { error: 'no' }, {
        status: failure === 'http' ? 422 : 200,
      });
    };
    const response = await POST(
      request(valid(), { 'x-test-client': '192.0.2.1' }),
    );
    assert.equal(response.status, 502);
    assert.equal((await response.json()).success, false);
  }
});
test('Missing, failed or malformed shared storage fails closed before sending', async () => {
  configure();
  let sends = 0;
  delete process.env.RATE_LIMIT_REDIS_URL;
  delete process.env.RATE_LIMIT_REDIS_TOKEN;
  global.fetch = async () => {
    sends++;
    throw new Error('No sends');
  };
  assert.equal(
    (await POST(request(valid(), { 'x-test-client': '192.0.2.1' }))).status,
    503,
  );
  assert.equal(sends, 0);
  configure();
  for (const result of [
    { error: 'unavailable' },
    { result: 'not-an-array' },
    { result: [999, 0] },
  ]) {
    global.fetch = async (url) => {
      assert.equal(url, 'https://redis.example');
      return Response.json(result);
    };
    assert.equal(
      (await POST(request(valid(), { 'x-test-client': '192.0.2.1' }))).status,
      503,
    );
  }
});
test('REST storage sends one atomic multi-key EVAL and trusts only a validated result tuple', async () => {
  configure();
  let command: unknown[] = [];
  global.fetch = async (_url, init) => {
    command = JSON.parse(init?.body as string);
    return Response.json({ result: [1, 600] });
  };
  const result = await guardSubmission(keyedDigest('192.0.2.1'), valid());
  assert.equal(result.status, 'rate');
  assert.equal(result.retryAfter, 600);
  assert.equal(command[0], 'EVAL');
  assert.equal(command[2], 4);
  assert.ok(String(command[1]).includes("redis.call('TIME')"));
  assert.ok(String(command[1]).includes('ZCOUNT'));
});
test('Turnstile optional without keys; partial configuration fails closed', () => {
  configure();
  assert.equal(getTurnstileConfig().enabled, false);
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-public';
  assert.throws(getTurnstileConfig);
  process.env.TURNSTILE_SECRET_KEY = 'test-secret';
  assert.equal(getTurnstileConfig().enabled, true);
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  assert.throws(getTurnstileConfig);
});
test('Turnstile missing, invalid, expired, reused, wrong-host and wrong-action tokens rejected', async () => {
  configure();
  const config = { enabled: true as const, secret: 'test-secret' };
  await assert.rejects(
    verifyTurnstile(undefined, 'portfolio.example', undefined, config),
    BotVerificationError,
  );
  for (const patch of [
    { success: false, 'error-codes': ['invalid-input-response'] },
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
    { hostname: 'attacker.example' },
    { action: 'login' },
    { challenge_ts: new Date(Date.now() - 301000).toISOString() },
    { challenge_ts: 'invalid' },
  ]) {
    global.fetch = async () =>
      Response.json({
        success: true,
        hostname: 'portfolio.example',
        action: 'contact',
        challenge_ts: new Date().toISOString(),
        ...patch,
      });
    await assert.rejects(
      verifyTurnstile('test-token', 'portfolio.example', undefined, config),
      BotVerificationError,
    );
  }
});
test('Turnstile sends secret only to official siteverify endpoint and validates the response', async () => {
  configure();
  global.fetch = async (url, init) => {
    assert.equal(
      url,
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    );
    const form = init?.body as URLSearchParams;
    assert.equal(form.get('secret'), 'test-secret');
    assert.equal(form.get('response'), 'test-token');
    assert.equal(form.get('remoteip'), '192.0.2.1');
    return Response.json({
      success: true,
      hostname: 'portfolio.example',
      action: 'contact',
      challenge_ts: new Date().toISOString(),
    });
  };
  await verifyTurnstile('test-token', 'portfolio.example', '192.0.2.1', {
    enabled: true,
    secret: 'test-secret',
  });
});
test('Enabled CAPTCHA missing token rejected before any provider or store request', async () => {
  configure();
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-public';
  process.env.TURNSTILE_SECRET_KEY = 'test-secret';
  let calls = 0;
  global.fetch = async () => {
    calls++;
    throw new Error('No network');
  };
  const result = await POST(request(valid()));
  assert.equal(result.status, 403);
  assert.equal((await result.json()).code, 'BOT_VERIFICATION_FAILED');
  assert.equal(calls, 0);
});
test('Bot verification error and verification-service outage prevent email delivery', async () => {
  configure();
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-public';
  process.env.TURNSTILE_SECRET_KEY = 'test-secret';
  for (const scenario of ['invalid', 'outage', 'network']) {
    global.fetch = async (url) => {
      if (url === 'https://redis.example')
        return Response.json({ result: [0, 0] });
      assert.equal(
        url,
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      );
      if (scenario === 'network') throw new Error('Mock timeout');
      return Response.json(
        { success: false },
        { status: scenario === 'outage' ? 503 : 200 },
      );
    };
    const response = await POST(
      request(
        { ...valid(), turnstileToken: 'test-token' },
        { 'x-test-client': '192.0.2.1' },
      ),
    );
    assert.equal(response.status, scenario === 'invalid' ? 403 : 503);
  }
});
test('Social configuration permits HTTPS personal profiles only; missing/invalid/repository links hidden', () => {
  assert.equal(profileUrl(undefined, 'github'), undefined);
  assert.equal(
    profileUrl('https://github.com/example-test-owner', 'github'),
    'https://github.com/example-test-owner',
  );
  assert.equal(
    profileUrl('https://www.linkedin.com/in/example-test-owner/', 'linkedin'),
    'https://www.linkedin.com/in/example-test-owner/',
  );
  for (const url of [
    'http://github.com/owner',
    'https://github.com/owner/repo',
    'https://github.com/login',
    'https://evil.example/owner',
    'https://user:password@github.com/owner',
    'https://github.com/owner?track=1',
    'https://github.com/owner#fragment',
  ])
    assert.equal(profileUrl(url, 'github'), undefined);
  for (const url of [
    'https://linkedin.com/company/test',
    'https://linkedin.com/in/user/extra',
    'https://linkedin.com/in/user%2frepo',
  ])
    assert.equal(profileUrl(url, 'linkedin'), undefined);
});
// No upload parser/scanner path is installed: every file, including a clean PDF, must be rejected.
for (const [label, content, mime] of [
  ['PDF', '%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF', 'application/pdf'],
  ['invalid signature', 'not a PDF', 'application/pdf'],
  ['renamed executable', 'MZ harmless test bytes', 'application/pdf'],
  ['renamed HTML', '<!doctype html><html>harmless</html>', 'application/pdf'],
  [
    'renamed SVG',
    '<svg xmlns="http://www.w3.org/2000/svg"/>',
    'application/pdf',
  ],
  ['renamed ZIP', 'PK\x03\x04 harmless fixture', 'application/pdf'],
  ['corrupted PDF', '%PDF-1.7\ncorrupt', 'application/pdf'],
  [
    'suspicious PDF',
    '%PDF-1.7\n/JavaScript /OpenAction\n%%EOF',
    'application/pdf',
  ],
  [
    'harmless EICAR fixture',
    'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*',
    'application/pdf',
  ],
  ['MIME spoof', '%PDF-1.7\n%%EOF', 'text/html'],
] as const)
  test(`Disabled attachment pipeline rejects ${label} without scanning, storage or sending`, async () => {
    configure();
    let network = 0;
    global.fetch = async () => {
      network++;
      throw new Error('No network');
    };
    const form = new FormData();
    form.set(
      'attachment',
      new Blob([content], { type: mime }),
      '../../renamed.pdf',
    );
    const response = await POST(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { origin: 'http://localhost:3000', host: 'localhost:3000' },
        body: form,
      }),
    );
    assert.equal(response.status, 415);
    assert.equal((await response.json()).code, 'ATTACHMENTS_DISABLED');
    assert.equal(network, 0);
  });
test('Oversized 5MB PDF rejected without parsing; JSON attachment fields cannot bypass disable policy', async () => {
  configure();
  const form = new FormData();
  form.set(
    'attachment',
    new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], {
      type: 'application/pdf',
    }),
    'test.pdf',
  );
  const response = await POST(
    new Request('http://localhost:3000/api/contact', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', host: 'localhost:3000' },
      body: form,
    }),
  );
  assert.equal(response.status, 415);
  for (const field of ['attachment', 'attachments', 'file', 'files']) {
    const res = await POST(
      request({ ...valid(), [field]: { filename: 'safe.pdf', data: '%PDF' } }),
    );
    assert.equal((await res.json()).code, 'ATTACHMENTS_DISABLED');
  }
});
test('configured social markup has the exact fixture URLs and safe external attributes; absent links render nothing', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { SocialLinks } = await import('../components/layout/social-links');
  const links = {
    email: undefined,
    linkedin: 'https://www.linkedin.com/in/example-test-owner/',
    github: 'https://github.com/example-test-owner',
  };
  const html = renderToStaticMarkup(SocialLinks({ links }));
  assert.ok(html.includes(`href="${links.linkedin}"`));
  assert.ok(html.includes(`href="${links.github}"`));
  assert.equal((html.match(/target="_blank"/g) || []).length, 2);
  assert.equal((html.match(/rel="noopener noreferrer"/g) || []).length, 2);
  assert.ok(html.includes('Visit Tohid Pourjalali on LinkedIn'));
  assert.equal(
    renderToStaticMarkup(
      SocialLinks({
        links: { email: undefined, linkedin: undefined, github: undefined },
      }),
    ),
    '',
  );
});
test('Redis command timeout fails closed instead of granting a send allowance', async () => {
  configure();
  const { evaluate } = await import('../lib/security/redis');
  await assert.rejects(
    evaluate(
      { eval: async () => new Promise<never>(() => {}) },
      'test',
      [],
      [],
    ),
    /timeout/,
  );
});
test('Configured production origin must use HTTPS', () => {
  configure();
  Object.assign(process.env, {
    NODE_ENV: 'production',
    CONTACT_ALLOWED_ORIGIN: 'http://localhost:3000',
  });
  assert.equal(originAllowed(request(valid())), false);
  process.env.CONTACT_ALLOWED_ORIGIN = 'https://portfolio.example';
  assert.equal(
    originAllowed(request(valid(), { origin: 'https://portfolio.example' })),
    true,
  );
});
test('owner-confirmed default social URLs match the exact user-supplied profiles', async () => {
  const { ownerProfiles } = await import('../config/social-links');
  assert.equal(ownerProfiles.githubUrl, 'https://github.com/tohidpourjalali');
  assert.equal(
    ownerProfiles.linkedinUrl,
    'https://linkedin.com/in/tohidpourjalali',
  );
  assert.equal(
    profileUrl(ownerProfiles.githubUrl, 'github'),
    ownerProfiles.githubUrl,
  );
  assert.equal(
    profileUrl(ownerProfiles.linkedinUrl, 'linkedin'),
    ownerProfiles.linkedinUrl,
  );
});
test('operator contact diagnostics show missing names without exposing secrets or making network requests', async () => {
  configure();
  delete process.env.EMAIL_PROVIDER;
  delete process.env.CONTACT_TO_EMAIL;
  delete process.env.CONTACT_FROM_EMAIL;
  process.env.SMTP_PASSWORD = 'do-not-leak-this-credential';
  let calls = 0;
  global.fetch = async () => {
    calls++;
    throw new Error('No network');
  };
  const { contactDiagnostics } = await import('../lib/email/diagnostics');
  const report = contactDiagnostics();
  assert.equal(report.emailConfigured, false);
  assert.ok(report.missing.includes('EMAIL_PROVIDER'));
  assert.ok(report.missing.includes('CONTACT_TO_EMAIL'));
  assert.ok(!JSON.stringify(report).includes('do-not-leak-this-credential'));
  assert.equal(calls, 0);
});
test('operator diagnostics distinguish complete configuration from live delivery confirmation', async () => {
  configure();
  process.env.CONTACT_ALLOWED_ORIGIN = 'https://portfolio.example';
  const { contactDiagnostics } = await import('../lib/email/diagnostics');
  const report = contactDiagnostics();
  assert.equal(report.emailConfigured, true);
  assert.deepEqual(report.missing, []);
  assert.deepEqual(report.issues, []);
  assert.ok(report.notes.some((note) => note.includes('not verified')));
});
