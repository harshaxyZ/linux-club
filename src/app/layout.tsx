import React from 'react';
import type { Metadata } from 'next';
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '../components/theme/ThemeProvider';

import { SITE } from '../lib/site';

// Self-hosted at build time by next/font: no render-blocking request to Google
// Fonts, no third-party origin in the CSP, and size-adjusted fallbacks so text
// does not jump when the web font arrives. Both are variable fonts, so one file
// each covers every weight.
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' });
// Display face for headings only: expressive, still very legible at large sizes.
const display = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap', variable: '--font-display', axes: ['opsz'] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.appUrl),
  title: 'OpenSource Students Club - DBIT',
  description:
    'Student-run Linux, DSA, and open source club at Don Bosco Institute of Technology. Daily sessions 4-6 PM, Lab A-306/A-228. Registration, test, interview, monthly evaluation.',
  // Favicon and apple-touch-icon come from the app/icon.png and
  // app/apple-icon.png file conventions, which Next fingerprints with a content
  // hash - so a changed logo busts the browser cache on its own.
  openGraph: {
    title: 'OpenSource Students Club (OSSC) - DBIT',
    description: `${SITE.tagline}. Student-run Linux, DSA, and open source club at ${SITE.college}.`,
    url: SITE.appUrl,
    siteName: SITE.name,
    images: [
      {
        url: '/og-image.jpg?v=2',
        width: 1200,
        height: 630,
        alt: `${SITE.name} - ${SITE.tagline}`,
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OpenSource Students Club (OSSC) - DBIT',
    description: `${SITE.tagline}. Student-run Linux, DSA, and open source club at ${SITE.college}.`,
    images: ['/og-image.jpg?v=2'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFAFA' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0C' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${display.variable} scroll-smooth`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('site_theme');
                  var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
                  var theme = saved || (prefersLight ? 'light' : 'dark');
                  if (theme === 'light') {
                    document.documentElement.classList.add('light');
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="grain min-h-screen bg-background text-ink font-body antialiased selection:bg-[var(--pop)] selection:text-[#0A0A0B]"
        suppressHydrationWarning
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-contrast focus:font-semibold"
        >
          Skip to content
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
