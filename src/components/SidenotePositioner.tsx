'use client';

import { useEffect, useRef } from 'react';

interface Sidenote {
  id: string;
  html: string;
}

interface SidenotePositionerProps {
  footnotes: Sidenote[];
  citations: Sidenote[];
  children: React.ReactNode;
}

export default function SidenotePositioner({
  footnotes,
  citations,
  children,
}: SidenotePositionerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const positionSidenotes = () => {
      const container = containerRef.current;
      if (!container) return;

      const contentEl = container.querySelector('.blog-content');
      if (!contentEl) return;

      const contentRect = contentEl.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      // Position footnotes (left side)
      const footnoteRefs = contentEl.querySelectorAll('.footnote-ref');
      const footnotesColumn = container.querySelector('.blog-footnotes');

      if (footnotesColumn) {
        const footnoteNotes = footnotesColumn.querySelectorAll('.sidenote');
        let previousBottom = -Infinity;

        footnoteRefs.forEach((ref, index) => {
          const refRect = ref.getBoundingClientRect();
          const sidenote = footnoteNotes[index] as HTMLElement;

          if (sidenote) {
            // Calculate position relative to container
            let targetTop = refRect.top - containerRect.top;

            // Adjust for sidenote height to center it with the reference
            const sidenoteHeight = sidenote.offsetHeight;
            targetTop -= sidenoteHeight / 4;

            // Keep each note below the one before it
            targetTop = Math.max(targetTop, previousBottom + 8);
            previousBottom = targetTop + sidenoteHeight;

            sidenote.style.position = 'absolute';
            sidenote.style.top = `${targetTop}px`;
            sidenote.style.right = '0';
            sidenote.style.width = '100%';
          }
        });
      }

      // Position citations (right side), in number order. References can sit in
      // the main text or in a footnote, and one can cite several, e.g. "1,2"
      const citationRefs = Array.from(container.querySelectorAll('.citation-ref'));
      const citationNotes = container.querySelectorAll<HTMLElement>('.blog-citations .sidenote');
      let previousCitationBottom = -Infinity;

      citationNotes.forEach((sidenote) => {
        const ref = citationRefs.find((el) =>
          (el.getAttribute('data-citation') || '').split(',').includes(sidenote.dataset.for || '')
        );
        if (!ref) return;

        // Center the note on its reference, but keep it below the one before it
        const sidenoteHeight = sidenote.offsetHeight;
        const refTop = ref.getBoundingClientRect().top - containerRect.top;
        const targetTop = Math.max(refTop - sidenoteHeight / 4, previousCitationBottom + 8);
        previousCitationBottom = targetTop + sidenoteHeight;

        sidenote.style.position = 'absolute';
        sidenote.style.top = `${targetTop}px`;
        sidenote.style.left = '0';
        sidenote.style.width = '100%';
      });
    };

    // Position on load and after fonts are ready
    positionSidenotes();

    // Re-position after fonts load (can affect layout)
    document.fonts?.ready.then(() => {
      positionSidenotes();
    });

    // Re-position on window resize
    window.addEventListener('resize', positionSidenotes);

    return () => {
      window.removeEventListener('resize', positionSidenotes);
    };
  }, [footnotes, citations]);

  return (
    <div ref={containerRef} className="blog-article-container">
      {/* Main content comes first so copied text and screen readers get the notes after it */}
      {children}

      {/* Left margin: Footnotes */}
      <aside className="blog-sidenotes blog-footnotes">
        {footnotes.map((fn) => (
          <div key={fn.id} className="sidenote" data-for={fn.id}>
            <span className="sidenote-number">{fn.id}</span>
            <span className="sidenote-text" dangerouslySetInnerHTML={{ __html: fn.html }} />
          </div>
        ))}
      </aside>

      {/* Right margin: Citations */}
      <aside className="blog-sidenotes blog-citations">
        {citations.map((cit) => (
          <div key={cit.id} className="sidenote citation" data-for={cit.id}>
            <span className="sidenote-key">[{cit.id}]</span>
            <span className="sidenote-text" dangerouslySetInnerHTML={{ __html: cit.html }} />
          </div>
        ))}
      </aside>
    </div>
  );
}
