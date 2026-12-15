import type { LinksFunction, MetaFunction } from 'react-router';

import brandFont from '@/assets/fonts/instrument-serif-regular.woff2?url';
import { Ribbon } from '@/landing/ribbon';
import { THEME_SCRIPT } from '@/landing/theme';
import { ThemeToggle } from '@/landing/theme-toggle';
import { Wordmark } from '@/landing/wordmark';
import { SITE_DESCRIPTION, SITE_URL } from '@/site';

import '@/landing/landing.css';

const TITLE = 'fontry • feel the fonts';
const OG_TITLE = 'Fontry — feel the fonts';

export const meta: MetaFunction = () => [
  { title: TITLE },
  { name: 'description', content: SITE_DESCRIPTION },
  { tagName: 'link', rel: 'canonical', href: `${SITE_URL}/` },
  { name: 'theme-color', content: '#ffffff' },
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: 'Fontry' },
  { property: 'og:title', content: OG_TITLE },
  { property: 'og:description', content: SITE_DESCRIPTION },
  { property: 'og:url', content: `${SITE_URL}/` },
  { property: 'og:image', content: `${SITE_URL}/og.jpg` },
  { property: 'og:image:width', content: '1200' },
  { property: 'og:image:height', content: '630' },
  { property: 'og:image:alt', content: 'Fontry wordmark: Feel the fonts.' },
  { name: 'twitter:card', content: 'summary_large_image' },
  { name: 'twitter:title', content: OG_TITLE },
  { name: 'twitter:description', content: SITE_DESCRIPTION },
  { name: 'twitter:image', content: `${SITE_URL}/og.jpg` },
];

// The wordmark is the largest thing on the page, so its font is fetched with the HTML.
export const links: LinksFunction = () => [
  { rel: 'preload', href: brandFont, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
];

export default function Landing() {
  return (
    <div className="landing">
      {/* Picks light or dark before the first paint. Hashed into the CSP at build. */}
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <Ribbon />
      <main className="landing-main">
        <Wordmark />
        <p className="landing-tagline">Feel the fonts.</p>
      </main>
      <footer className="landing-corners">
        <p>Coming soon</p>
        <ThemeToggle />
        <p>2027</p>
      </footer>
    </div>
  );
}
