import type { MetaFunction } from 'react-router';

export const meta: MetaFunction = () => [
  { title: 'Page not found • fontry' },
  { name: 'robots', content: 'noindex' },
];

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
    </main>
  );
}
