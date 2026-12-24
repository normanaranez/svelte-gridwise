// Serves a docs build the way GitHub Pages does, so e2e sees what users get: /<slug> → <slug>.html with 200,
// directories → index.html, files as-is, and anything else → 404.html with status 404. `vite preview` answers unknown
// paths with a 200, which hides broken links (React's lesson, 2026-12-11). e2e/site-shell.spec.ts also starts one on
// the public build (build-public) to see that the spike pages 404 there.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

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
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

const isFile = (p) => existsSync(p) && statSync(p).isFile();

/**
 * @param {{ root?: string; port?: number; base?: string }} options `root` is a folder of apps/docs (`build` by default),
 *   `port` 0 picks a free one.
 * @returns {Promise<{ url: string; close: () => Promise<void> }>}
 */
export function startDocsServer({ root: dir = 'build', port = 5199, base: rawBase = '' } = {}) {
  const root = fileURLToPath(new URL(`../${dir}/`, import.meta.url));
  const base = rawBase.replace(/\/$/, '');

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

  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const file = resolve(pathname);
    const body = file ?? join(root, '404.html');
    if (!isFile(body)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found (no build yet)');
      return;
    }
    res.writeHead(file ? 200 : 404, { 'Content-Type': types[extname(body)] ?? 'application/octet-stream' });
    createReadStream(body).pipe(res);
  });

  return new Promise((done) => {
    server.listen(port, () => {
      const address = server.address();
      const actual = typeof address === 'object' && address ? address.port : port;
      done({
        url: `http://localhost:${actual}${base}`,
        close: () => new Promise((closed) => server.close(() => closed())),
      });
    });
  });
}
