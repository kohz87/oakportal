import { describe, expect, it } from "vitest";
import type { AgreementAttrs } from "@/lib/templates/sections/agreement-attrs-schema";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { agreementLetterSample } from "../../../../../tests/helpers/agreement-letter-sample";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { compareConvertedWords } from "./compare-converted-words";
import { convertOakDoc } from "./convert-oak-doc";

const convert = async (bytes: Uint8Array) => {
  let id = 0;
  const converted = await convertOakDoc(bytes, () => "s" + ++id);
  return { ...converted, words: await compareConvertedWords(bytes, converted) };
};
const all = (node: TiptapNode, type: string): TiptapNode[] => [...(node.type === type ? [node] : []), ...(node.content ?? []).flatMap((child) => all(child, type))];
const printed = (doc: TiptapNode) => all(doc, "oakAgreement").map((node) => (node.attrs as AgreementAttrs).prints);

describe("converting an engagement letter", () => {
  it.each([{ fees: "chargeRows" }, { fees: "chargeLines" }, { fees: "standard", companies: "standard" }, { servicesOnNewPage: false }] as const)("misses nothing and prints the same words (%o)", async (options) => {
    const { doc, notes, words, repeats } = await convert(await agreementLetterSample(options));
    expect(notes.filter((note) => note.part === "missing")).toEqual([]);
    expect(words).toMatchObject({ ran: true, differences: [], same: true });
    expect(findTemplateDocProblem(doc)).toBeNull();
    expect(printed(doc).map((prints) => prints.part)).toEqual(["services", "fees", "companies"]);
    expect(all(doc, "oakSignature").map((node) => node.attrs?.purpose)).toEqual(["provider", "clientAcceptance", "specimen", "provider", "statementOfWork"]);
    expect(Object.values(repeats)).toEqual(["repeat.signers", "repeat.authorisedRepresentatives", "repeat.signers"]);
    expect(listSections(doc).flatMap(({ attrs }) => attrs.repeat ?? [])).toEqual(["signers", "authorisedRepresentatives", "signers"]);
  });

  it("keeps the words of the fee table and what each row stands for", async () => {
    const { doc } = await convert(await agreementLetterSample());
    const [services, fees] = printed(doc);
    expect(((fees as { rows: unknown }).rows as { part: string }[]).map(({ part }) => part)).toEqual(["once", "company", "company", "service", "charge", "once"]);
    expect(JSON.stringify(fees)).toContain("ZZ Statement of work");
    const line = { type: "paragraph", attrs: { textAlign: "justify" }, content: [{ type: "text", text: "x" }] };
    expect(services).toEqual({ part: "services", newPage: true, align: "justify", model: { lines: [line, line], off: [] } });
  });

  it("says so when a layout does not fit, and prints the standard one", async () => {
    const W = wordSample();
    const field = (name: string) => W.field("agreement.feeTable." + name);
    const slot = (row: string) => W.control("agreement.feeTable", W.table([W.control("agreement.feeTable.company", W.control("agreement.feeTable.sowRow", row))]));
    const cases = {
      "a field of its own": slot(W.row([W.p(field("sowName") + W.field("company.uen")), W.p(field("sowAmount"))])),
      "a charge and its amount on one line": slot(W.row([W.p(field("sowName")), W.p(field("chargeDescription") + W.run(" ") + field("chargeAmount"))])),
      "text beside the table": W.control("agreement.feeTable", W.text("ZZ beside") + W.table([W.control("agreement.feeTable.company", W.control("agreement.feeTable.sowRow", W.row([W.p(field("sowName"))])))])),
    };
    for (const [name, body] of Object.entries(cases)) {
      const { doc, notes, words } = await convert(await W.file(W.text("ZZ before") + body));
      expect(notes.filter((note) => note.part === "missing").map((note) => note.code), name).toEqual(["agreement-block"]);
      expect(printed(doc)[0], name).toEqual({ part: "fees", rows: null });
      expect(words.same, name).toBe(false);
    }
  });

  it("keeps wording a signature marker holds, and reports a marker it does not know", async () => {
    const W = wordSample();
    const kept = await convert(await W.file(W.p(W.run("ZZ by ") + W.control("oakdoc.signature.v1.provider", W.run("ZZ Jane"))) + W.p(W.run("ZZ at ") + W.control("oakdoc.signature.v1.sow-client", W.run("[Signature: Client]")))));
    expect(kept.words).toMatchObject({ same: true });
    expect(JSON.stringify(kept.doc)).toContain("ZZ Jane");
    expect(JSON.stringify(kept.doc)).not.toContain("[Signature");
    expect(all(kept.doc, "oakSignature")).toHaveLength(2);
    const unknown = await convert(await W.file(W.control("oakdoc.signature.v2.witness", W.text("ZZ sign"))));
    expect(unknown.notes.map((note) => note.code)).toEqual(["signature-marker"]);
  });
});
