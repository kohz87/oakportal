import { splitHighlightMany } from "../_lib/split-highlight-many";

export interface VaultPageTextProps {
  text: string | null;
  /** The words to mark: the search term, or the values the AI read. */
  terms: readonly string[];
  marks: boolean;
  pageNumber: number;
}

// The text the reader found on one page. With marks on, each match of a term is highlighted.
export function VaultPageText({ text, terms, marks, pageNumber }: VaultPageTextProps) {
  if (!text) {
    return <p className="mut">No text was found on page {pageNumber}.</p>;
  }
  const pieces = marks ? splitHighlightMany(text, terms) : [{ text, highlight: false }];
  return (
    <section className="card vpage-text-card" aria-label={"Text on page " + pageNumber}>
      <p className="vpage-text">
        {pieces.map((piece, index) =>
          piece.highlight ? (
            <span key={index} className="hl">
              {piece.text}
            </span>
          ) : (
            <span key={index}>{piece.text}</span>
          ),
        )}
      </p>
    </section>
  );
}
