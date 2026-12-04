import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { site } from '@/config/site';
import './globals.css';
export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  ...(site.url
    ? { metadataBase: new URL(site.url), alternates: { canonical: site.url } }
    : {}),
  openGraph: {
    title: site.title,
    description: site.description,
    type: 'website',
    locale: 'en_US',
    ...(site.url
      ? {
          url: site.url,
          images: [
            {
              url: new URL('/social-card', site.url).toString(),
              width: 1200,
              height: 630,
              alt: 'Tohid Pourjalali — Mechanical Engineer, Robotics & AI',
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
    ...(site.url
      ? { images: [new URL('/social-card', site.url).toString()] }
      : {}),
  },
  robots: { index: Boolean(site.url), follow: Boolean(site.url) },
};
const themeScript = `try{document.documentElement.dataset.theme=localStorage.getItem('portfolio-theme')==='light'?'light':'dark'}catch{document.documentElement.dataset.theme='dark'}`;
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
