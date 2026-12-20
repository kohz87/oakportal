import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormFaqBlock } from "./PublicFormFaqBlock";
import { PublicFormHeading } from "./PublicFormHeading";
import { PublicFormInfoImage } from "./PublicFormInfoImage";
import { PublicFormInfoLink } from "./PublicFormInfoLink";
import { PublicFormInfoText } from "./PublicFormInfoText";

export interface PublicFormStaticBlockProps {
  field: PublicFormField;
  /** The staff preview: a block with a refused address says so. */
  preview?: boolean;
}

// Text the form shows on its own (a paragraph, HTML, a heading, an image, a link, a FAQ or a page break). Takes no answer.
export function PublicFormStaticBlock({ field, preview = false }: PublicFormStaticBlockProps) {
  if (field.type === "PAGE_BREAK") return <hr style={{ border: 0, borderTop: "1px solid var(--hair)", margin: 0 }} />;
  if (field.faq) return <PublicFormFaqBlock faq={field.faq} id={"faq-" + field.id} />;
  const info = field.info;
  if (!info) return null;
  if (info.kind === "heading") return <PublicFormHeading info={info} />;
  if (info.kind === "image") return <PublicFormInfoImage info={info} preview={preview} />;
  if (info.kind === "link") return <PublicFormInfoLink info={info} preview={preview} />;
  return <PublicFormInfoText info={info} />;
}
