import type { LinksFunction, MetaFunction } from 'react-router';

import brandFont from '@/assets/fonts/instrument-serif-regular.woff2?url';
import { Glows } from '@/landing/glows';
import { SiteFooter } from '@/landing/site-footer';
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
      <Glows />
      <main className="landing-main">
        <p className="landing-tag">Coming soon</p>
        <Wordmark />
        <p className="landing-tagline">Feel the fonts.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
