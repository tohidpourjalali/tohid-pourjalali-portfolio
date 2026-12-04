import type { NextConfig } from 'next';
const turnstileOrigin = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? ' https://challenges.cloudflare.com'
  : '';
const config: NextConfig = {
  poweredByHeader: false,
  // Separate output directory only for isolated configured-widget QA; normal deployments use .next.
  distDir: process.env.PORTFOLIO_TEST_BUILD_DIR || '.next',
  agentRules: false,
  experimental: { agentUpgrade: false },
  allowedDevOrigins: ['*.e2b.app'],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // Inline bootstrap prevents a theme flash. Next.js also emits inline hydration scripts.
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'" +
              turnstileOrigin +
              (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '') +
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ws: wss:" +
              turnstileOrigin +
              "; frame-src 'self'" +
              turnstileOrigin +
              "; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
