import type { MetadataRoute } from 'next';
import { site } from '@/config/site';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: site.url ? '/' : undefined,
      disallow: site.url ? '/api/' : '/',
    },
    ...(site.url
      ? { sitemap: `${site.url.replace(/\/$/, '')}/sitemap.xml` }
      : {}),
  };
}
