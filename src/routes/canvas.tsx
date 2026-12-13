import type { MetaFunction } from 'react-router';

export const meta: MetaFunction = () => [
  { title: 'canvas • fontry' },
  { name: 'robots', content: 'noindex' },
];

export default function Canvas() {
  return <main />;
}
