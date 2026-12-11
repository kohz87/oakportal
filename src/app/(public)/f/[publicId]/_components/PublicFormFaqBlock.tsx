// One imported FAQ block: each question opens to its answer. Plain HTML, no script, so it needs no client code. The title,
// questions and answers are sanitised before they reach the page.
import { sanitizeFormHtml } from "@/server/forms/public/sanitize-form-html";
import type { FaqBlock } from "@/server/forms/public/read-faq-block";

export interface PublicFormFaqBlockProps {
  faq: FaqBlock;
}

export function PublicFormFaqBlock({ faq }: PublicFormFaqBlockProps) {
  return (
    <div className="pub-faq">
      <div className="field pub-label" dangerouslySetInnerHTML={{ __html: sanitizeFormHtml(faq.title) }} />
      {faq.items.map((item, i) => (
        <details key={i} open={faq.open === "all" || (faq.open === "first" && i === 0)}>
          <summary dangerouslySetInnerHTML={{ __html: sanitizeFormHtml(item.header) }} />
          <div className="foot-note" dangerouslySetInnerHTML={{ __html: sanitizeFormHtml(item.bodyHtml) }} />
        </details>
      ))}
    </div>
  );
}
