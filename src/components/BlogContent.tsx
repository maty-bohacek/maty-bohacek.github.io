import { remark } from 'remark';
import html from 'remark-html';
import SidenotePositioner from './SidenotePositioner';

interface BlogContentProps {
  content: string;
}

// Collapse sorted numbers into ranges: 1,2,3,5 becomes "1–3,5"
function formatNumberRanges(sorted: number[], render: (n: number) => string): string {
  const ranges: [number, number][] = [];
  for (const n of sorted) {
    const last = ranges[ranges.length - 1];
    if (last && n === last[1] + 1) {
      last[1] = n;
    } else {
      ranges.push([n, n]);
    }
  }
  return ranges.map(([start, end]) => (start === end ? render(start) : `${render(start)}–${render(end)}`)).join(',');
}

function parseFootnotesAndCitations(markdown: string): {
  cleanedMarkdown: string;
  footnotes: { id: string; text: string }[];
  citations: { id: string; text: string }[];
} {
  const footnotes: { id: string; text: string }[] = [];
  const citations: { id: string; text: string }[] = [];

  // Extract footnote definitions [^1]: Footnote text here
  const footnoteDefRegex = /^\[\^(\d+)\]:\s*(.+)$/gm;
  let match;
  while ((match = footnoteDefRegex.exec(markdown)) !== null) {
    footnotes.push({ id: match[1], text: match[2] });
  }

  // Extract citation definitions [@key]: Citation text here
  const citationDefRegex = /^\[@([^\]]+)\]:\s*(.+)$/gm;
  while ((match = citationDefRegex.exec(markdown)) !== null) {
    citations.push({ id: match[1], text: match[2] });
  }

  // Remove definition lines from markdown
  let cleanedMarkdown = markdown
    .replace(/^\[\^(\d+)\]:\s*.+$/gm, '')
    .replace(/^\[@([^\]]+)\]:\s*.+$/gm, '');

  // Number citations [@key] in reading order, where a footnote's citations
  // come at the point the footnote is referenced
  const citationNumbers = new Map<string, number>();
  const citationUrls = new Map<number, string>();
  const readingOrder = cleanedMarkdown.replace(
    /\[\^(\d+)\]/g,
    (_, id: string) => footnotes.find((fn) => fn.id === id)?.text ?? ''
  );
  for (const [, key] of Array.from(readingOrder.matchAll(/\[@([^\]]+)\]/g))) {
    if (citationNumbers.has(key)) continue;
    const number = citationNumbers.size + 1;
    citationNumbers.set(key, number);
    const url = citations.find(({ id }) => id === key)?.text.match(/\]\((https?:[^)\s]+)\)/);
    if (url) citationUrls.set(number, url[1]);
  }

  const linkNumber = (n: number) => {
    const url = citationUrls.get(n);
    return url ? `<a href="${url}">${n}</a>` : String(n);
  };

  // Adjacent citations share one bracket, like [1–2] or [5,7]
  const renderCitations = (text: string) =>
    text.replace(/\[@[^\]]+\](?:[ \t]*\[@[^\]]+\])*/g, (group) => {
      const numbers = Array.from(group.matchAll(/\[@([^\]]+)\]/g), ([, key]) => citationNumbers.get(key)!);
      const sorted = Array.from(new Set(numbers)).sort((a, b) => a - b);
      return `<span class="citation-ref" data-citation="${sorted.join(',')}">[${formatNumberRanges(sorted, linkNumber)}]</span>`;
    });

  // Replace footnote references [^1] with numbered superscript spans
  cleanedMarkdown = renderCitations(cleanedMarkdown).replace(
    /\[\^(\d+)\]/g,
    '<sup class="footnote-ref" data-footnote="$1">$1</sup>'
  );

  const numberedCitations = citations
    .filter(({ id }) => citationNumbers.has(id))
    .map(({ id, text }) => ({ id: String(citationNumbers.get(id)), text }))
    .sort((a, b) => Number(a.id) - Number(b.id));

  return {
    cleanedMarkdown,
    footnotes: footnotes.map(({ id, text }) => ({ id, text: renderCitations(text) })),
    citations: numberedCitations,
  };
}

async function markdownToHtml(markdown: string): Promise<string> {
  const result = await remark()
    .use(html, { sanitize: false })
    .process(markdown);
  return result.toString();
}

// Notes are single paragraphs shown inline, so drop the wrapping <p>
async function renderNotes(notes: { id: string; text: string }[]) {
  return Promise.all(
    notes.map(async ({ id, text }) => ({
      id,
      html: (await markdownToHtml(text)).trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1'),
    }))
  );
}

export default async function BlogContent({ content }: BlogContentProps) {
  const { cleanedMarkdown, footnotes, citations } = parseFootnotesAndCitations(content);
  const [htmlContent, footnoteNotes, citationNotes] = await Promise.all([
    markdownToHtml(cleanedMarkdown),
    renderNotes(footnotes),
    renderNotes(citations),
  ]);

  return (
    <SidenotePositioner footnotes={footnoteNotes} citations={citationNotes}>
      {/* Main content */}
      <div
        className="blog-content"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
    </SidenotePositioner>
  );
}
