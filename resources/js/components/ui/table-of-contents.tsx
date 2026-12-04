import { useMemo } from 'react';

type Heading = {
  id: string;
  text: string;
  level: number;
};

export function TableOfContents({ body, className }: { body: string; className?: string }) {
  const headings = useMemo(() => extractHeadings(body), [body]);

  if (headings.length === 0) return null;

  return (
    <aside className={`sticky top-8 ${className || ''}`}>
      <h3 className="mb-3 text-sm font-semibold text-foreground tracking-tight uppercase">
        Isi Konten
      </h3>
      <ul className="space-y-1.5 text-sm">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              className={`
                block rounded-md px-2 py-1 text-left transition-colors
                hover:bg-muted hover:text-foreground
              `}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractHeadings(html: string): Heading[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const elements = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');

  const seen = new Map<string, number>();
  return Array.from(elements).map((el, index) => {
    const tagName = el.tagName.toLowerCase();
    const level = parseInt(tagName.replace('h', ''), 10) || 2;
    const baseId = slugify(el.textContent || '') || `heading-${index}`;
    const count = seen.get(baseId) || 0;
    seen.set(baseId, count + 1);
    const id = count > 0 ? `${baseId}-${count}` : baseId;
    // Mark the element so the DOM can pick up the id when rendered
    el.setAttribute('id', id);

    return {
      id,
      text: el.textContent?.trim() || '',
      level,
    };
  });
}
