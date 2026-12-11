#!/usr/bin/env node
// Serves build/ under /docs/ the way GitHub Pages does: files as they are and
// folders as their index.html (a folder without its trailing slash redirects
// to it), with byte ranges so videos can seek. `docusaurus serve` instead
// redirects files such as fonts to trailing-slash URLs when trailingSlash is on.
//   npm run preview [-- <port>]
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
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

async function send(response, status, file, range) {
  const body = await readFile(file);
  const headers = {'content-type': types[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes'};
  const match = status === 200 && range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, body.length - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), body.length - 1) : body.length - 1;
    if (start > end || start >= body.length) {
      response.writeHead(416, {'content-range': `bytes */${body.length}`}).end();
      return;
    }
    headers['content-range'] = `bytes ${start}-${end}/${body.length}`;
    response.writeHead(206, headers).end(body.subarray(start, end + 1));
    return;
  }
  response.writeHead(status, headers).end(body);
}

// Starts the server on the given port (0 picks a free one) and resolves to
// its base URL, ending in /docs/.
export async function serveBuild(port = 0) {
  const server = createServer(async (request, response) => {
    let path;
    try {
      path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (!path.startsWith('/docs/')) {
      response.writeHead(302, {location: '/docs/'}).end();
      return;
    }
    const file = join(buildDir, path.slice('/docs/'.length), path.endsWith('/') ? 'index.html' : '');
    if (!path.endsWith('/') && (await stat(file).catch(() => null))?.isDirectory()) {
      const {search} = new URL(request.url, 'http://localhost');
      response.writeHead(301, {location: `${path}/${search}`}).end();
      return;
    }
    try {
      await send(response, 200, file, request.headers.range);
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
