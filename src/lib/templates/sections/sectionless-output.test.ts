import { describe, expect, it } from "vitest";
import { AGM_NOTICE_DOC } from "../../../../prisma/seed-data/docs/agm-notice-doc";
import { CONFIDENTIALITY_PARTIAL_DOC } from "../../../../prisma/seed-data/docs/confidentiality-partial-doc";
import { ENGAGEMENT_LETTER_DOC } from "../../../../prisma/seed-data/docs/engagement-letter-doc";
import { SIGN_OFF_PARTIAL_DOC } from "../../../../prisma/seed-data/docs/sign-off-partial-doc";
import { TYPED_LINES_RESOLUTION_DOC } from "../../../../tests/helpers/typed-lines-resolution-doc";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { EMPTY_TEMPLATE_DOC } from "../empty-template-doc";
import { renderTemplateHtml } from "../render-template-html";

const DATA = {
  today: "22 Dec 2026",
  company: { name: "ZZ UX TEST Kopi Pte. Ltd.", uen: "201812345K", registeredAddress: "8 Holland Hill" },
  officers: [
    { name: "ZZ Mei Tan", role: "Director", idNumber: "S••••567D" },
    { name: "ZZ Joyce Lee", role: "Secretary" },
  ],
  "engagement.fee": "S$1,200.00",
};
const PARTIALS = [
  { name: "confidentiality", contentJson: CONFIDENTIALITY_PARTIAL_DOC },
  { name: "sign-off", contentJson: SIGN_OFF_PARTIAL_DOC },
];
const TEMPLATES = { AGM_NOTICE_DOC, CONFIDENTIALITY_PARTIAL_DOC, DIRECTORS_RESOLUTION_DOC: TYPED_LINES_RESOLUTION_DOC, ENGAGEMENT_LETTER_DOC, SIGN_OFF_PARTIAL_DOC, EMPTY_TEMPLATE_DOC };

// New documents name the bundled font first (2C), set its figures level and keep the words before a signature block with it; nothing else on
// the page may differ.
const withoutBundledFont = (html: string) => html.replace("11pt/1.5 Gelasio,Georgia", "11pt/1.5 Georgia").replace(";font-variant-numeric:lining-nums", "").replace('p:has(+div[style*="break-inside:avoid"]){break-after:avoid}', "");

// The stored snapshot was written by the code from before sections existed. It must never be updated for a change to sections.
describe("a template without sections prints and is stored as it was before sections", () => {
  it.each(Object.entries(TEMPLATES))("%s", (_name, doc) => {
    expect(withoutBundledFont(renderTemplateHtml({ contentJson: doc, contentHtml: null, data: DATA, partials: PARTIALS }))).toMatchSnapshot("printed");
    expect(prepareTemplateWrite(doc)).toMatchSnapshot("stored");
  });
});
