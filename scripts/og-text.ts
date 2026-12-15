// Renders the text layer of the Open Graph image (docs/architecture.md section 3).
// Run: node scripts/og-text.ts <out.png>, then python3 scripts/og/og_image.py <out.png>.
// Uses the committed Instrument Serif files, so no network is needed.
import { readFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const font = async (name: string) =>
  (await readFile(new URL(`../src/assets/fonts/${name}`, import.meta.url))).toString('base64');

const html = `<!doctype html><html><head><style>
@font-face{font-family:B;src:url(data:font/woff2;base64,${await font('instrument-serif-regular.woff2')})}
@font-face{font-family:B;font-style:italic;src:url(data:font/woff2;base64,${await font('instrument-serif-italic.woff2')})}
*{margin:0}body{width:1200px;height:630px;background:#fff;font-family:B;color:#2a2a2a;font-synthesis:none}
.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding-bottom:10px}
h1{font-size:150px;font-weight:400;letter-spacing:-0.025em;line-height:1}
p{font-size:38px;color:#262626;font-style:italic}
</style></head><body><div class="c"><h1>Fontry</h1><p>Feel the fonts.</p></div></body></html>`;

const out = process.argv[2] ?? 'og-text.png';
// CHROMIUM_PATH lets you point at an already-installed Chromium.
const executablePath = process.env['CHROMIUM_PATH'];
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 2,
});
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
