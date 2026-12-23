import { numberDocument } from "@/lib/templates/numbering/number-document";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { renderAgreement } from "./render-agreement";

// What one block prints for this agreement, for the editors: by the renderer that prints the letter, so both read the same.
export function agreementBlockHtml(prints: AgreementPrints, agreement: OakDocAgreement): string {
  return renderAgreement(
    { type: OAK_AGREEMENT, attrs: { prints } },
    { data: {}, aliases: {} },
    { mode: "source", partials: new Map(), sections: new Map(), numbers: numberDocument([]), pageBreaks: new Set(), fields: new Map(), signatures: new Map(), agreement },
  );
}
