import type { MetaFunction } from 'react-router';
import { Navigate } from 'react-router';

export const meta: MetaFunction = () => [
  { title: 'canvas • fontry' },
  { name: 'robots', content: 'noindex' },
];

// The canvas isn't built yet. With no saved work, /canvas goes to the landing page
// (docs/architecture.md section 3), and nobody has saved work yet.
export default function Canvas() {
  return <Navigate to="/" replace />;
}
