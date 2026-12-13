import { rename, rm, rmdir } from 'node:fs/promises';
import path from 'node:path';

import type { Config } from '@react-router/dev/config';

// docs/architecture.md section 3: no server, public pages pre-built to static HTML.
// The catch-all route is pre-rendered at /404, then moved to the root 404.html that
// Cloudflare serves with a real 404 status (not_found_handling: "404-page").
export default {
  appDirectory: 'src',
  buildDirectory: 'dist',
  ssr: false,
  prerender: ['/', '/canvas', '/404'],
  async buildEnd({ viteConfig }) {
    const client = viteConfig.environments.client?.build.outDir ?? 'dist/client';
    await rename(path.join(client, '404/index.html'), path.join(client, '404.html'));
    await rmdir(path.join(client, '404'));
    // Cloudflare serves 404.html for unknown paths, so the SPA fallback is never used.
    await rm(path.join(client, '__spa-fallback.html'));
  },
} satisfies Config;
