// `pnpm --filter docs preview [port]`: serves build/ (or $DOCS_OUT) the way GitHub Pages does (server.mjs).
import { startDocsServer } from './server.mjs';

const { url } = await startDocsServer({
  root: process.env.DOCS_OUT ?? 'build',
  port: Number(process.argv[2] ?? process.env.PORT ?? 5199),
  base: process.env.DOCS_BASE ?? '',
});
console.log(`docs: ${url}/`);
