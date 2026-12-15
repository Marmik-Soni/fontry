import type { MetaFunction } from 'react-router';
import { Link } from 'react-router';

import '@/landing/landing.css';

export const meta: MetaFunction = () => [
  { title: 'Page not found • fontry' },
  { name: 'robots', content: 'noindex' },
];

export default function NotFound() {
  return (
    <div className="landing">
      <main className="landing-main">
        <h1 className="not-found-title">Page not found</h1>
        <Link to="/" className="not-found-link">
          Back to Fontry
        </Link>
      </main>
    </div>
  );
}
