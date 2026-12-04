// Only invoked by the isolated real-Redis integration suite. No network email is sent.
import { createNativeRedisStore } from '../../lib/security/redis';
import { guardSubmission } from '../../lib/security/rate-limit';
import { keyedDigest } from '../../lib/security/identity';
async function main() {
  const store = createNativeRedisStore(process.env.REDIS_TEST_URL!);
  try {
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        guardSubmission(
          keyedDigest('192.0.2.55'),
          {
            name: 'Test Visitor',
            email: 'visitor@example.com',
            subject: 'General Inquiry',
            message: `A harmless multi-process controlled test ${process.pid}-${i}`,
            website: '',
            startedAt: Date.now() - 5000,
          },
          store,
        ),
      ),
    );
    console.log(JSON.stringify(results));
  } finally {
    await store.close();
  }
}
void main().catch(() => {
  console.error('Limiter worker failed');
  process.exitCode = 1;
});
