import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// Visitor text and code use American English, as the team agreed in November 2026.
// Comments are left alone, so they're stripped before checking.
const BRITISH = /\b\w*(colour|neighbour|centre|behaviour|favour|honour|grey|organis|recognis|normalis|visualis|cancell|modell)\w*\b/gi;
const ROOT = new URL('..', import.meta.url).pathname;

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(js|ts|astro)$/.test(name) && !/\.test\.js$/.test(name) ? [path] : [];
  });
}

const withoutComments = (text) => text
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/(^|[^:'"\w])\/\/.*$/gm, '$1');

describe('American English', () => {
  it('has no British spellings in visitor text or code', () => {
    const found = sourceFiles(ROOT).flatMap((file) =>
      [...withoutComments(readFileSync(file, 'utf8')).matchAll(BRITISH)].map((m) => `${relative(ROOT, file)}: ${m[0]}`));
    expect(found).toEqual([]);
  });
});
