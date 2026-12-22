// Serves build/ the way GitHub Pages does, so e2e sees what users get: /<slug> → <slug>.html with 200, directories
// → index.html, files as-is, and anything else → 404.html with status 404. `vite preview` answers unknown paths with
// a 200, which hides broken links (React's lesson, 2026-12-11).
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../build/', import.meta.url));
const port = Number(process.argv[2] ?? process.env.PORT ?? 5199);
const base = (process.env.DOCS_BASE ?? '').replace(/\/$/, '');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

const isFile = (p) => existsSync(p) && statSync(p).isFile();

function resolve(pathname) {
  if (base && !pathname.startsWith(base)) return null;
  const rel = normalize(decodeURIComponent(pathname.slice(base.length))).replace(/^(\.\.[/\\])+/, '');
  const file = join(root, rel);
  if (!file.startsWith(root.replace(/\/$/, ''))) return null;
  if (isFile(file)) return file;
  if (isFile(join(file, 'index.html'))) return join(file, 'index.html');
  if (!rel.endsWith('/') && isFile(`${file}.html`)) return `${file}.html`;
  return null;
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  const file = resolve(pathname);
  const status = file ? 200 : 404;
  const body = file ?? join(root, '404.html');
  res.writeHead(status, { 'Content-Type': types[extname(body)] ?? 'application/octet-stream' });
  createReadStream(body).pipe(res);
}).listen(port, () => console.log(`docs: http://localhost:${port}${base}/`));
