import { rename, rm, rmdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Config } from '@react-router/dev/config';

import { SITE_URL } from './src/site.ts';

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
    // Section 3: every crawler is welcome, AI ones included. Only public pages go in the sitemap.
    await writeFile(
      path.join(client, 'robots.txt'),
      `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
    );
    await writeFile(
      path.join(client, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n</urlset>\n`,
    );
  },
} satisfies Config;
