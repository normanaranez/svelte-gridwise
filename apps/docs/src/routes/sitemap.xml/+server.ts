import { pages, siteUrl } from '../../nav';

export const prerender = true;

export function GET() {
  const urls = pages.map((p) => `  <url><loc>${siteUrl}${p.slug}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
