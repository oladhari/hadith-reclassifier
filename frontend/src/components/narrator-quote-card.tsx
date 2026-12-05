import type { ComponentProps, ReactNode } from "react";
import { HighlightedScan } from "./highlighted-scan";

type QuotePage = {
  pdf: string;
  locator: string;
  highlightScope?: "entry";
  scan?: ComponentProps<typeof HighlightedScan>;
};

export function NarratorQuoteCard({ id, critic, title, locator, quote, pages, note, previewOpen, children }: {
  id?: string;
  critic: string;
  title: string;
  locator: string;
  quote: string;
  pages: QuotePage[];
  note?: string;
  previewOpen?: boolean;
  children?: ReactNode;
}) {
  return (
    <article className="narrator-finding" id={id}>
      <h3>{critic} · {title} · {locator}</h3>
      <blockquote><p><mark>{quote}</mark></p></blockquote>
      {pages.map(page => (
        <div key={page.pdf}>
          <a className="button button-dark" href={page.pdf} target="_blank" rel="noopener">
            افتح صفحة {title}{pages.length > 1 ? ` (${page.locator})` : ""} بصيغة PDF ↗
          </a>
          {note && <p className="small">{note}</p>}
          {page.scan && (
            <details className="quote-context" open={previewOpen}>
              <summary>{page.highlightScope === "entry" ? "عاين الترجمة مظللة في صورة الصفحة" : "عاين العبارة مظللة في صورة الصفحة"}{pages.length > 1 ? ` (${page.locator})` : ""}</summary>
              <HighlightedScan {...page.scan} />
            </details>
          )}
        </div>
      ))}
      {children}
    </article>
  );
}
