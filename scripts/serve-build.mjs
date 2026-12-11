#!/usr/bin/env node
// Serves build/ under /docs/ the way GitHub Pages does: files as they are and
// folders as their index.html. `docusaurus serve` instead redirects files such
// as fonts to trailing-slash URLs when trailingSlash is on.
//   npm run preview [-- <port>]
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const buildDir = fileURLToPath(new URL('../build', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

async function send(response, status, file) {
  const body = await readFile(file);
  response.writeHead(status, {'content-type': types[extname(file)] ?? 'application/octet-stream'}).end(body);
}

// Starts the server on the given port (0 picks a free one) and resolves to
// its base URL, ending in /docs/.
export async function serveBuild(port = 0) {
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (!path.startsWith('/docs/')) {
      response.writeHead(302, {location: '/docs/'}).end();
      return;
    }
    const file = join(buildDir, path.slice('/docs/'.length), path.endsWith('/') ? 'index.html' : '');
    try {
      await send(response, 200, file);
    } catch {
      await send(response, 404, join(buildDir, '404.html')).catch(() => response.writeHead(404).end());
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {server, url: `http://127.0.0.1:${server.address().port}/docs/`};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const {url} = await serveBuild(Number(process.argv[2] ?? 3000));
  console.log(`Serving build/ at ${url}`);
}
