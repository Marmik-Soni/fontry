import type { MetaFunction } from 'react-router';

export const meta: MetaFunction = () => [
  { title: 'fontry • feel the fonts' },
  {
    name: 'description',
    content: 'Fontry is a free, open-source font tester that runs in your browser. No signup.',
  },
  { tagName: 'link', rel: 'canonical', href: 'https://fontry.marmiksoni.co/' },
];

export default function Landing() {
  return (
    <main>
      <h1>Fontry</h1>
    </main>
  );
}
