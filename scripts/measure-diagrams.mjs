#!/usr/bin/env node
// Records each Mermaid diagram's rendered size in
// src/theme/Mermaid/diagramSizes.json. The diagram component reserves that
// space before Mermaid (loaded lazily) draws, so the page does not jump.
//
// Run `npm run measure-diagrams` after `npm run build`. It drives an installed
// Google Chrome, or set CHROME_PATH to another Chrome or Chromium binary.
// A diagram without a recorded size still works; it only reserves a default
// height while it loads.
import {createServer} from 'node:http';
import {readFile, writeFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const buildDir = join(root, 'build');
const output = join(root, 'src/theme/Mermaid/diagramSizes.json');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml'};

// Serve build/ under /docs/ like production: files as-is, folders as index.html.
const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (!path.startsWith('/docs/')) {
    response.writeHead(404).end();
    return;
  }
  let file = join(buildDir, path.slice('/docs/'.length));
  if (path.endsWith('/')) file = join(file, 'index.html');
  try {
    const body = await readFile(file);
    response.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/docs/`;

const sitemap = await readFile(join(buildDir, 'sitemap.xml'), 'utf8');
const pages = [...sitemap.matchAll(/<loc>https:\/\/[^/]+\/docs\/([^<]*)<\/loc>/g)].map((match) => match[1]);

const browser = await chromium.launch(
  process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'},
);
const page = await browser.newPage({viewport: {width: 1366, height: 900}});
const sizes = {};
for (const path of pages) {
  await page.goto(base + path, {waitUntil: 'networkidle'});
  const count = await page.locator('figure[data-diagram-key]').count();
  for (let index = 0; index < count; index += 1) {
    const figure = page.locator('figure[data-diagram-key]').nth(index);
    await figure.scrollIntoViewIfNeeded();
    await figure.locator('.docusaurus-mermaid-container svg').waitFor({timeout: 20000});
    const [key, size] = await figure.evaluate((element) => {
      const box = element.querySelector('.docusaurus-mermaid-container svg').viewBox.baseVal;
      return [element.dataset.diagramKey, [Math.round(box.width * 10) / 10, Math.round(box.height * 10) / 10]];
    });
    sizes[key] = size;
  }
}
await browser.close();
server.close();

const sorted = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(output, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Recorded ${Object.keys(sorted).length} diagram sizes in ${output}`);
