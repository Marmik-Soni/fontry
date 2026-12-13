import type { Config } from '@react-router/dev/config';

// docs/architecture.md section 3: no server, public pages pre-built to static HTML.
export default {
  appDirectory: 'src',
  buildDirectory: 'dist',
  ssr: false,
  prerender: ['/', '/canvas'],
} satisfies Config;
