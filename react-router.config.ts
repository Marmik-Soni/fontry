import { createHash } from 'node:crypto';
import { readFile, readdir, rename, rm, rmdir, writeFile } from 'node:fs/promises';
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
    // Section 11: allow exactly the inline scripts the pre-built pages carry.
    const pages = (await readdir(client, { recursive: true })).filter((f) => f.endsWith('.html'));
    const html = await Promise.all(pages.map((page) => readFile(path.join(client, page), 'utf8')));
    const hashes = new Set<string>();
    for (const [, code = ''] of html
      .join('')
      .matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
      hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
    }
    const headersFile = path.join(client, '_headers');
    const headers = await readFile(headersFile, 'utf8');
    await writeFile(
      headersFile,
      headers.replaceAll('__INLINE_SCRIPT_HASHES__', [...hashes].join(' ')),
    );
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
