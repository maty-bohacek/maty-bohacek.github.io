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

  // Replace citation references [@key] with styled spans
  cleanedMarkdown = cleanedMarkdown.replace(
    /\[@([^\]]+)\]/g,
    '<span class="citation-ref" data-citation="$1">[$1]</span>'
  );

  return { cleanedMarkdown, footnotes, citations };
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
