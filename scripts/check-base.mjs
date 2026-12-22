// Checks a finished build for paths that would break under the site's base path.
//
//   SITE_BASE=/voronoi-app/ npm run build
//   SITE_BASE=/voronoi-app/ node scripts/check-base.mjs [folder, default dist]
//
// Fails if a root-relative path (one starting with a single `/`) in the built HTML, CSS or
// JavaScript falls outside SITE_BASE, or if one in HTML or CSS points to a file that isn't there.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { normalizeBase } from './site-base.mjs';

const dist = resolve(process.argv[2] ?? 'dist');
const base = normalizeBase(process.env.SITE_BASE);

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`No build found: ${join(dist, 'index.html')} is missing. Run the build first.`);
  process.exit(1);
}

const files = readdirSync(dist, { recursive: true })
  .map((name) => join(dist, name))
  .filter((file) => statSync(file).isFile());

// JavaScript is full of strings that start with a slash and aren't addresses. Only those whose
// first part is the base, or a real page, file or folder of this site, count.
const siteNames = new Set(readdirSync(dist).map((name) => name.replace(/\.html$/, '')));
const isSiteAddress = (path) =>
  (base !== '/' && path.startsWith(base)) || siteNames.has(path.slice(1).split(/[/?#]/)[0]);

const isRootRelative = (path) => /^\/(?!\/)/.test(path);
const matches = (text, pattern) => [...text.matchAll(pattern)].map((m) => m.slice(1).find((g) => g !== undefined));

function pathsInCss(text) {
  return [
    ...matches(text, /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi),
    ...matches(text, /@import\s+(?:"([^"]*)"|'([^']*)')/gi),
  ].filter(isRootRelative);
}

function pathsInJs(text) {
  return matches(text, /["'`](\/[^"'`\s\\]*)/g).filter((path) => isRootRelative(path) && isSiteAddress(path));
}

function pathsInHtml(text) {
  const values = matches(text, /[\w:-]+\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g);
  return [
    ...values,                                                          // href, src, action, data-src, …
    ...values.flatMap((v) => v.split(',').slice(1).map((s) => s.trim())), // later entries of a srcset
    ...matches(text, /content\s*=\s*["']?\s*\d+\s*;\s*url=\s*'?([^"'>\s]+)/gi), // redirect pages
  ].filter(isRootRelative).map((path) => path.split(/\s/)[0].replaceAll('&amp;', '&'));
}

const inBase = (path) => path.startsWith(base) || path.split(/[?#]/)[0] === base.slice(0, -1);

function targetExists(path) {
  const file = join(dist, decodeURIComponent(path.split(/[?#]/)[0].slice(base.length)));
  if (existsSync(file) && statSync(file).isFile()) return true;
  return existsSync(join(file, 'index.html')) || existsSync(`${file}.html`);
}

const problems = new Set();
let checked = 0;

function check(file, paths, { mustExist }) {
  for (const path of paths) {
    checked += 1;
    const where = `${relative(dist, file)}: ${path}`;
    if (!inBase(path)) problems.add(`${where} (outside ${base})`);
    else if (mustExist && !targetExists(path)) problems.add(`${where} (nothing there)`);
  }
}

for (const file of files) {
  const type = extname(file);
  if (!['.html', '.css', '.js', '.mjs'].includes(type)) continue;
  const text = readFileSync(file, 'utf8');
  if (type === '.html') {
    check(file, [...pathsInHtml(text), ...pathsInCss(text)], { mustExist: true });
    check(file, pathsInJs(text), { mustExist: false });
  } else if (type === '.css') {
    check(file, pathsInCss(text), { mustExist: true });
  } else {
    check(file, pathsInJs(text), { mustExist: false });
  }
}

if (!checked) problems.add('No root-relative paths found at all, so nothing was checked.');

if (problems.size) {
  console.error(`Path check failed for base ${base}\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`Path check passed for base ${base}: ${checked} paths checked.`);
