import type { Ctx } from "../../../src/lib/ctx/types";
import { saveLetterhead } from "../../../src/server/templates/save-letterhead";

// A text-only letterhead (no images) for the firm. Saved through the real service, so it is sanitized and audited.
export async function seedLetterhead(ctx: Ctx): Promise<void> {
  await saveLetterhead(ctx, {
    headerHtml: '<p style="text-align:left"><strong>Oaktree Advisory</strong></p><p style="font-size:10pt">Corporate secretarial and accounting services</p>',
    footerHtml: '<p style="text-align:center;font-size:9pt">Oaktree Advisory, 10 Anson Road, #20-01, Singapore 079903</p>',
    pageMargins: { top: 30, right: 20, bottom: 25, left: 20 },
    isEnabled: true,
  });
}
