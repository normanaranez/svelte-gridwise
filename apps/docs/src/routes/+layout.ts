// Every page is prerendered at build time; `<slug>.html` (no trailing slash) is what GitHub Pages serves at /<slug>
// with a 200 (React's seo-pages lesson, 2026-12-21).
export const prerender = true;
export const trailingSlash = 'never';
