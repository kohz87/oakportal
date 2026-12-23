import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { makeLiveDocument } from "@/lib/live-doc/make-live-document";
import { liveStateSchema } from "@/lib/live-doc/live-state-schema";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { convertOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { readFilledWords } from "@/lib/templates/oak-doc/to-tiptap/read-filled-words";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { fillOakDoc } from "@/lib/templates/oak-doc/fill-oak-doc";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import type { OakDocAgreement } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { escapeHtml } from "@/lib/templates/escape-html";
import { agreementLetterSample, type LetterSampleOptions } from "../../../../tests/helpers/agreement-letter-sample";

const word = fc.constantFrom("ZZ Kopi Pte. Ltd.", "ZZ Tax & GST", "ZZ {{company.name}}", "ZZ <b>bold</b>", "Payroll", "payroll ", "ZZ \"Quote\"", "ZZ Söhne", "ZZ {{fee.chargeAmount}}");
// The money of a fee line as agreementFeeText words it, in both forms: tiers and "included" too.
const money = fc.oneof(
  fc.tuple(fc.integer({ min: 0, max: 5_000_000 }), fc.constantFrom("per month", "per year", "once")).map(([cents, often]) => {
    const text = "S$" + (cents / 100).toLocaleString("en-SG", { minimumFractionDigits: 2 }) + " " + often;
    return { amountText: text, wholeAmountText: text.replace(".00 ", " ") };
  }),
  fc.constant({ amountText: "Included", wholeAmountText: "Included" }),
  fc.constant({ amountText: "Up to 100: S$800.00\nAbove 100: S$5.00 per transaction", wholeAmountText: "Up to 100: S$800\nAbove 100: S$5 per transaction" }),
);
const agreement: fc.Arbitrary<OakDocAgreement> = fc.integer({ min: 1, max: 3 }).chain((count) => {
  const ids = Array.from({ length: count }, (_, index) => "c" + index);
  return fc.record({
    entities: fc.tuple(...ids.map((id) => fc.record({ id: fc.constant(id), name: word, uen: fc.constantFrom("ZZ1", "2026ZZ") }))) as fc.Arbitrary<OakDocAgreement["entities"]>,
    services: fc.array(
      fc.record({ name: word, words: fc.array(word, { maxLength: 2 }), fees: fc.array(fc.tuple(fc.constantFrom(...ids), fc.option(word), money), { maxLength: 3 }) }).map(({ name, words, fees }) => ({
        id: name,
        name,
        html: words.map((one) => "<p>" + escapeHtml(one) + "</p>").join(""),
        // A charge without a description of its own is named like its service, as New agreement does for a single fee.
        fees: fees.map(([entityId, description, amounts]) => ({ entityId, description: description ?? name, ...amounts })),
      })),
      { maxLength: 3 },
    ),
  });
});
const PEOPLE = {
  "repeat.signers": ["ZZ Ann", "ZZ Bo"].map((name) => ({ values: { "signer.name": name, "signer.role": "Director" }, dates: {} })),
  "repeat.authorisedRepresentatives": ["ZZ Cy"].map((name) => ({ values: { "authorisedRepresentative.name": name, "authorisedRepresentative.role": "Manager", "authorisedRepresentative.email": "zz@example.com", "authorisedRepresentative.phoneAfterEmail": "" }, dates: {} })),
};
const VALUES = { "company.name": "ZZ Main Pte. Ltd.", "system.preparerName": "ZZ Preparer", "agreement.agreementDate": "9 Jul 2026", "agreement.effectiveDate": "1 Aug 2026", "agreement.term": "2 years", "custom.letter_note": "ZZ noted" };
const LAYOUTS: LetterSampleOptions[] = [{ fees: "chargeRows" }, { fees: "chargeLines" }, { fees: "standard", companies: "standard", servicesOnNewPage: false }];

const plain = (text: string) => text.replace(/\s+/g, " ").trim();
// The printed words, cell by cell and line by line, without the lines to sign on.
const wordsOf = (html: string) => plain(decodeXmlText(html.replace(/<(?:\/(?:p|h\d|li|td|th|tr)|br)[^>]*>/g, " ").replace(/<[^>]+>/g, "")).replace(/_{5,}/g, " "));

describe("an engagement letter in Oakportal", () => {
  it.each(LAYOUTS)("prints the same words and amounts as the Word letter, whatever the agreement (%o)", async (layout) => {
    const bytes = await agreementLetterSample(layout);
    let id = 0;
    const { doc } = await convertOakDoc(bytes, () => "s" + ++id);
    const sections = listSections(doc);
    await fc.assert(
      fc.asyncProperty(agreement, async (made) => {
        const filled = await fillOakDoc(bytes, { values: VALUES, dates: {}, items: PEOPLE, agreement: made });
        const word = plain(readFilledWords((await readZipPart(await openDocxZip(filled.bytes), "word/document.xml")) ?? ""));
        const live = makeLiveDocument({
          template: doc, partials: new Map(), decisions: decideSections(sections, { values: {} }), data: VALUES, specs: [], peopleIdKeys: {}, idKeys: {}, agreement: made, companyName: "ZZ Main", at: "2026-07-09T00:00:00.000Z", byId: null,
          people: Object.fromEntries(sections.flatMap(({ attrs }) => (attrs.repeat ? [[liveListName(attrs)!, PEOPLE[("repeat." + attrs.repeat) as keyof typeof PEOPLE].map((one, index) => toLivePerson({ key: "k" + index, values: one.values }))]] : []))),
        });
        expect(liveStateSchema.safeParse(JSON.parse(JSON.stringify(live.state))).success).toBe(true);
        expect(wordsOf(renderLiveHtml(live))).toBe(word);
      }),
      { numRuns: 150 },
    );
  });
});
