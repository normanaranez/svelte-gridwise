/**
 * React's scripts/seo-pages.ts `describePage`: a page's search-result description is its opening prose. React reads
 * `src/pages/<slug>.mdx`; this site's pages are `src/routes/<slug>/+page.svx`, which start with a `<script>` block.
 * vite.config.ts hands the result to the layout's head (`__PAGE_DESCRIPTIONS__`).
 */
import { readFileSync } from 'node:fs';

const routesDir = new URL('../src/routes/', import.meta.url);

/** Markdown or MDX inline text as plain text: links keep their text, inline code keeps its content, JSX tags go. */
function plainText(markdown: string): string {
  return markdown
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2
        ? part.slice(1, -1)
        : part
            .replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/<[^>]+>/g, '')
            .replace(/\*\*|__|(?<!\w)[*_](?!\s)|(?<!\s)[*_](?!\w)/g, ''),
    )
    .join('')
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A page's opening prose, as plain text cut to fit a search snippet: the first paragraph, joined by what follows it
 * (often the list it introduces) while short.
 */
export function describeSource(source: string, fallback: string): string {
  const blocks = source
    // The page's <script> (and <style>) blocks may hold blank lines, so they go before splitting into paragraphs.
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(#|<|import |export |\||>|```)/.test(block));
  let text = '';
  for (const block of blocks) {
    text = text ? `${text} ${plainText(block)}` : plainText(block);
    if (text.length >= 120 && !text.endsWith(':')) break;
  }
  if (!text) return fallback;
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).replace(/[\s,;:]+\S*$/, '')}…`;
}

/** The description of the page at `slug` (`''` is the overview, which has no markdown source: `fallback`). */
export function describePage(slug: string, fallback: string): string {
  let source: string;
  try {
    source = readFileSync(new URL(`${slug ? `${slug}/` : ''}+page.svx`, routesDir), 'utf8');
  } catch {
    return fallback;
  }
  return describeSource(source, fallback);
}
