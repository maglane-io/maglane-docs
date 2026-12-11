#!/usr/bin/env node
// Fails when a Mermaid diagram in docs/ has no recorded size in
// src/theme/Mermaid/diagramSizes.json. Without one, the page jumps when the
// diagram draws. Fix it with `npm run build && npm run measure-diagrams`.
import {readFile, readdir} from 'node:fs/promises';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// Same as src/theme/Mermaid/diagramKey.ts.
function diagramKey(source) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

async function markdownFiles(dir) {
  const entries = await readdir(dir, {withFileTypes: true});
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return /\.mdx?$/.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

const sizes = JSON.parse(await readFile(join(root, 'src/theme/Mermaid/diagramSizes.json'), 'utf8'));
const missing = [];
for (const file of await markdownFiles(join(root, 'docs'))) {
  // Skip examples inside longer fences, such as ````text blocks.
  const text = (await readFile(file, 'utf8')).replace(/^(`{4,})[^\n]*\n[\s\S]*?^\1$/gm, '');
  for (const match of text.matchAll(/^```mermaid\n([\s\S]*?)\n```$/gm)) {
    const title = /accTitle:\s*(.+)/.exec(match[1])?.[1] ?? 'untitled diagram';
    if (!sizes[diagramKey(match[1])]) missing.push(`${relative(root, file)}: ${title}`);
  }
}
if (missing.length > 0) {
  console.error('These diagrams have no recorded size:');
  for (const entry of missing) console.error(`  ${entry}`);
  console.error('Run `npm run build && npm run measure-diagrams` and commit diagramSizes.json.');
  process.exit(1);
}
console.log('Every diagram has a recorded size.');
