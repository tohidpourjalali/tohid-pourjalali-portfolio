import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  createNativeRedisStore,
  closeRedisConnection,
} from '../lib/security/redis';
import {
  guardSubmission,
  guardRequest,
  deliveryKeys,
  KEY_PREFIX,
} from '../lib/security/rate-limit';
import { keyedDigest, clientKey } from '../lib/security/identity';
import { POST } from '../app/api/contact/route';
const url = process.env.REDIS_TEST_URL || 'redis://127.0.0.1:6380/15';
const parsed = new URL(url);
if (
  !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) ||
  parsed.pathname !== '/15'
)
  throw new Error(
    'Security suite requires isolated loopback Redis DB 15; never use production Redis.',
  );
const originalEnv = { ...process.env };
const originalFetch = global.fetch;
const admin = createClient({
  url,
  socket: { connectTimeout: 2000, reconnectStrategy: false },
});
admin.on('error', () => {});
const store = createNativeRedisStore(url);
const fixture = (i = 0) => ({
  name: 'Test Visitor',
  email: `visitor${i}@example.com`,
  subject: 'Engineering Discussion' as const,
  message: `This is a harmless isolated security test message ${i}-${randomUUID()}`,
  website: '',
  startedAt: Date.now() - 5000,
});
const key = (ip = '192.0.2.1') => keyedDigest(ip);
async function now() {
  const value = (await admin.sendCommand(['TIME'])) as string[];
  return Number(value[0]) * 1000 + Math.floor(Number(value[1]) / 1000);
}
async function seed(k: string, ages: number[]) {
  const time = await now();
  await admin.zAdd(
    k,
    ages.map((age) => ({ score: time - age, value: randomUUID() })),
  );
}
async function ageAll(k: string, age: number) {
  const time = await now();
  const values = await admin.zRange(k, 0, -1);
  for (const value of values) await admin.zAdd(k, { score: time - age, value });
}
const request = (
  data = fixture(),
  ip = '192.0.2.1',
  other: Record<string, string> = {},
) =>
  new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
      'content-type': 'application/json',
      'x-test-client': ip,
      ...other,
    },
    body: JSON.stringify(data),
  });
before(async () => {
  await admin.connect();
});
beforeEach(async () => {
  process.env = { ...originalEnv };
  for (const k of Object.keys(process.env))
    if (
      /^(CONTACT_|RATE_LIMIT_|REDIS_URL|TURNSTILE_|NEXT_PUBLIC_TURNSTILE)/.test(
        k,
      )
    )
      delete process.env[k];
  Object.assign(process.env, {
    REDIS_URL: url,
    CONTACT_HASH_SECRET: 'integration-test-only-secret-at-least-32-characters',
    CONTACT_TRUSTED_IP_HEADER: 'x-test-client',
    EMAIL_PROVIDER: 'resend',
    EMAIL_API_KEY: 'test-not-a-real-key',
    CONTACT_TO_EMAIL: 'owner@example.com',
    CONTACT_FROM_EMAIL: 'sender@example.com',
  });
  await admin.flushDb();
  global.fetch = originalFetch;
});
after(async () => {
  await closeRedisConnection();
  await store.close();
  if (admin.isOpen) admin.destroy();
  process.env = { ...originalEnv };
  global.fetch = originalFetch;
});
test('real Redis: first attempt allowed, second within ten minutes denied', async () => {
  const first = fixture();
  assert.equal((await guardSubmission(key(), first, store)).status, 'ok');
  const result = await guardSubmission(key(), fixture(), store);
  assert.equal(result.status, 'rate');
  assert.ok(result.retryAfter >= 599 && result.retryAfter <= 601);
  const keys = deliveryKeys(key(), first);
  assert.equal(await admin.zCard(keys[0]), 1);
  assert.equal(await admin.zCard(keys[2]), 1);
  assert.ok((await admin.pTTL(keys[0])) > 86300000);
});
test('real Redis: request allowed after ten-minute window without resetting rolling daily history', async () => {
  const first = fixture();
  await guardSubmission(key(), first, store);
  const keys = deliveryKeys(key(), first);
  await ageAll(keys[0], 601000);
  assert.equal((await guardSubmission(key(), fixture(), store)).status, 'ok');
  assert.equal(await admin.zCard(keys[0]), 2);
});
test('real Redis: fifth daily attempt allowed; sixth rejected even after short cooldown', async () => {
  const data = fixture();
  const keys = deliveryKeys(key(), data);
  await seed(keys[0], [601000, 1201000, 1801000, 2401000]);
  assert.equal((await guardSubmission(key(), data, store)).status, 'ok');
  await ageAll(keys[0], 601000);
  const sixth = await guardSubmission(key(), fixture(), store);
  assert.equal(sixth.status, 'rate');
  assert.ok(sixth.retryAfter > 85000);
  assert.equal(await admin.zCard(keys[0]), 5);
});
test('real Redis: 24h window is rolling, expires old attempts but not recent ones', async () => {
  const data = fixture();
  const keys = deliveryKeys(key(), data);
  await seed(keys[0], [86300000, 85000000, 84000000, 83000000, 82000000]);
  assert.equal((await guardSubmission(key(), data, store)).status, 'rate');
  await admin.del(keys[0]);
  await seed(keys[0], [86401000, 85000000, 84000000, 83000000, 82000000]);
  assert.equal((await guardSubmission(key(), data, store)).status, 'ok');
  assert.equal(await admin.zCard(keys[0]), 5);
});
test('real Redis: configurable daily limit of three is enforced', async () => {
  process.env.CONTACT_DAILY_LIMIT = '3';
  const data = fixture();
  await seed(deliveryKeys(key(), data)[0], [601000, 1201000, 1801000]);
  assert.equal((await guardSubmission(key(), data, store)).status, 'rate');
});
test('real Redis: different IPs have independent short limits', async () => {
  assert.equal(
    (await guardSubmission(key('192.0.2.1'), fixture(1), store)).status,
    'ok',
  );
  assert.equal(
    (await guardSubmission(key('192.0.2.2'), fixture(2), store)).status,
    'ok',
  );
});
test('real Redis: spoofed forwarding headers cannot change a trusted ingress identity', async () => {
  const a = new Headers({
    'x-test-client': '192.0.2.1',
    'x-forwarded-for': '203.0.113.1',
  });
  const b = new Headers({
    'x-test-client': '192.0.2.1',
    'x-forwarded-for': '203.0.113.2',
  });
  assert.equal(clientKey(a), clientKey(b));
  assert.equal(
    (await guardSubmission(clientKey(a), fixture(1), store)).status,
    'ok',
  );
  assert.equal(
    (await guardSubmission(clientKey(b), fixture(2), store)).status,
    'rate',
  );
});
test('real Redis: 24 concurrent same-IP attempts produce exactly one reservation', async () => {
  const results = await Promise.all(
    Array.from({ length: 24 }, (_, i) =>
      guardSubmission(key(), fixture(i), store),
    ),
  );
  assert.equal(results.filter((x) => x.status === 'ok').length, 1);
  assert.equal(results.filter((x) => x.status === 'rate').length, 23);
  assert.equal(await admin.zCard(`${KEY_PREFIX}:global`), 1);
});
test('real Redis: two independent Node processes cannot bypass the shared atomic limit', async () => {
  const run = promisify(execFile);
  const results = await Promise.all(
    [1, 2].map(() =>
      run(
        process.execPath,
        ['--import', 'tsx', 'tests/fixtures/limiter-worker.ts'],
        {
          env: { ...process.env, REDIS_TEST_URL: url },
          cwd: process.cwd(),
          timeout: 15000,
        },
      ),
    ),
  );
  const values = results.flatMap(
    (x) => JSON.parse(x.stdout) as { status: string }[],
  );
  assert.equal(values.length, 20);
  assert.equal(values.filter((x) => x.status === 'ok').length, 1);
  assert.equal(await admin.zCard(`${KEY_PREFIX}:global`), 1);
});
test('real Redis: global rolling cap stops distinct IP/email senders', async () => {
  process.env.CONTACT_GLOBAL_LIMIT = '2';
  for (let i = 1; i <= 2; i++)
    assert.equal(
      (await guardSubmission(key(`192.0.2.${i}`), fixture(i), store)).status,
      'ok',
    );
  assert.equal(
    (await guardSubmission(key('192.0.2.3'), fixture(3), store)).status,
    'rate',
  );
  assert.equal(await admin.zCard(`${KEY_PREFIX}:global`), 2);
});
test('real Redis: global daily and email daily caps remain after short windows expire', async () => {
  process.env.CONTACT_GLOBAL_DAILY_LIMIT = '3';
  await seed(`${KEY_PREFIX}:global`, [3601000, 7201000, 10801000]);
  assert.equal((await guardSubmission(key(), fixture(), store)).status, 'rate');
  await admin.flushDb();
  const data = fixture();
  await seed(
    deliveryKeys(key(), data)[1],
    [601000, 1201000, 1801000, 2401000, 3001000],
  );
  assert.equal(
    (await guardSubmission(key('192.0.2.99'), data, store)).status,
    'rate',
  );
});
test('real Redis: duplicates are rejected atomically without consuming another send allowance', async () => {
  const data = fixture();
  assert.equal((await guardSubmission(key(), data, store)).status, 'ok');
  assert.equal((await guardSubmission(key(), data, store)).status, 'duplicate');
  assert.equal(await admin.zCard(`${KEY_PREFIX}:global`), 1);
});
test('real Redis: pre-verification request limiter blocks automated repeated requests', async () => {
  for (let i = 0; i < 12; i++)
    assert.equal((await guardRequest(key(), store)).status, 'ok');
  assert.equal((await guardRequest(key(), store)).status, 'rate');
  assert.equal(await admin.zCard(`${KEY_PREFIX}:global`), 0);
});
test('actual handler + real Redis: accepted provider call then second IP attempt is rate-limited', async () => {
  let sends = 0;
  global.fetch = async (url) => {
    assert.equal(url, 'https://api.resend.com/emails');
    sends++;
    return Response.json({ id: 'mock-provider-ack' });
  };
  assert.equal((await POST(request())).status, 200);
  const limited = await POST(request());
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 599);
  assert.equal(sends, 1);
});
test('actual handler + real Redis: concurrent requests cannot produce multiple provider calls', async () => {
  let sends = 0;
  global.fetch = async () => {
    sends++;
    return Response.json({ id: 'mock-ack' });
  };
  const results = await Promise.all(
    Array.from({ length: 10 }, () => POST(request())),
  );
  assert.equal(results.filter((x) => x.status === 200).length, 1);
  assert.equal(sends, 1);
});
test('actual handler + real Redis: failed/uncertain provider delivery retains cooldown', async () => {
  let sends = 0;
  global.fetch = async () => {
    sends++;
    return Response.json({ error: 'provider unavailable' }, { status: 503 });
  };
  assert.equal((await POST(request())).status, 502);
  assert.equal((await POST(request())).status, 429);
  assert.equal(sends, 1);
});
test('actual handler: unavailable real Redis connection fails closed without sending', async () => {
  await closeRedisConnection();
  process.env.REDIS_URL = 'redis://127.0.0.1:1/15';
  let sends = 0;
  global.fetch = async () => {
    sends++;
    throw new Error('No sending');
  };
  const response = await POST(request());
  assert.equal(response.status, 503);
  assert.equal(sends, 0);
  await closeRedisConnection();
});
