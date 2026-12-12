import { sanitizeFormHtml } from "@/server/forms/public/sanitize-form-html";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormFaqBlock } from "./PublicFormFaqBlock";

export interface PublicFormStaticBlockProps {
  field: PublicFormField;
}

// Text the form shows on its own (a paragraph, HTML or a page break). Takes no answer.
export function PublicFormStaticBlock({ field }: PublicFormStaticBlockProps) {
  if (field.type === "PAGE_BREAK") return <hr style={{ border: 0, borderTop: "1px solid var(--hair)", margin: 0 }} />;
  if (field.faq) return <PublicFormFaqBlock faq={field.faq} />;
  const content = field.helpText ?? field.label ?? "";
  if (field.type === "HTML") {
    return <div className="foot-note" dangerouslySetInnerHTML={{ __html: sanitizeFormHtml(content) }} />;
  }
  return <p className="foot-note">{content}</p>;
}
