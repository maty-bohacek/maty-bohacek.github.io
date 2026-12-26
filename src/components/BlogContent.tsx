import { remark } from 'remark';
import html from 'remark-html';
import SidenotePositioner from './SidenotePositioner';

interface BlogContentProps {
  content: string;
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

  // Replace footnote references [^1] with numbered superscript spans
  cleanedMarkdown = cleanedMarkdown.replace(
    /\[\^(\d+)\]/g,
    '<sup class="footnote-ref" data-footnote="$1">$1</sup>'
  );

  // Number citations [@key] in order of first appearance, like [1]
  const citationNumbers = new Map<string, string>();
  cleanedMarkdown = cleanedMarkdown.replace(/\[@([^\]]+)\]/g, (_, key: string) => {
    if (!citationNumbers.has(key)) {
      citationNumbers.set(key, String(citationNumbers.size + 1));
    }
    const number = citationNumbers.get(key);
    return `<span class="citation-ref" data-citation="${number}">[${number}]</span>`;
  });

  const numberedCitations = citations
    .filter(({ id }) => citationNumbers.has(id))
    .map(({ id, text }) => ({ id: citationNumbers.get(id)!, text }))
    .sort((a, b) => Number(a.id) - Number(b.id));

  return { cleanedMarkdown, footnotes, citations: numberedCitations };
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
