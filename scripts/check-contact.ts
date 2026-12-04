import { loadEnvConfig } from '@next/env';
async function main() {
  // Same env-file precedence as Next. Ignore diagnostics noise; never echo credential values.
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production', {
    info: () => {},
    error: () => {},
  });
  const { contactDiagnostics } = await import('../lib/email/diagnostics');
  const report = contactDiagnostics();
  console.log(
    `Email configuration: ${report.emailConfigured ? 'present (not delivery-tested)' : 'NOT CONFIGURED'}`,
  );
  if (report.missing.length)
    console.log(
      'Missing environment variable names:\n' +
        report.missing.map((key) => `  - ${key}`).join('\n'),
    );
  for (const issue of report.issues) console.log('Issue: ' + issue);
  for (const note of report.notes) console.log('Note: ' + note);
  console.log(
    'Set secrets in .env.local locally or in your deployment environment, then restart/redeploy. .env.example alone is not loaded by Next.',
  );
  process.exitCode = report.missing.length || report.issues.length ? 1 : 0;
}
void main().catch(() => {
  console.error(
    'Contact configuration check failed. Inspect your local environment settings.',
  );
  process.exitCode = 1;
});
