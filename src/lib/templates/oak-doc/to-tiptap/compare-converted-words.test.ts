import { describe, expect, it } from "vitest";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { compareConvertedWords } from "./compare-converted-words";
import { convertOakDoc } from "./convert-oak-doc";

const W = wordSample();
const compare = async (body: string, parts: Record<string, string> = {}) => {
  const bytes = await W.file(body, {}, parts);
  let id = 0;
  const made = await convertOakDoc(bytes, () => "s" + ++id);
  return { codes: made.notes.map((note) => note.code), words: await compareConvertedWords(bytes, made) };
};
const styles = (list: string) => ({ "word/styles.xml": "<w:styles NS>" + list + "</w:styles>" });
const CAPS = "<w:rPr><w:caps/></w:rPr>";

describe("comparing the words of a Word template and its Oakportal version", () => {
  it.each([
    ["by the field's title", W.p(W.field("company.name", "Name · UPPERCASE")), {}],
    ["by the run", W.p(W.field("company.name", "Name", "<w:caps/>")), {}],
    ["in small capitals", W.p(W.field("company.name", "Name", "<w:smallCaps/>")), {}],
    ["by the style of the paragraph", W.p(W.field("company.name"), '<w:pStyle w:val="Loud"/>'), styles('<w:style w:type="paragraph" w:styleId="Loud"><w:basedOn w:val="Base"/></w:style><w:style w:type="paragraph" w:styleId="Base">' + CAPS + "</w:style>")],
    ["by the style every paragraph has", W.text("Quiet words"), styles('<w:style w:type="paragraph" w:default="1" w:styleId="Normal">' + CAPS + "</w:style>")],
  ])("sees capitals that are lost: %s", async (_how, body, parts) => {
    const { words } = await compare(body, parts);
    expect(words).toMatchObject({ ran: true, same: false });
    expect(words.differences[0]!.word).toBe(words.differences[0]!.word.toUpperCase());
  });

  it("text the converter types in capitals itself is the same", async () => {
    expect((await compare(W.p(W.run("Loud words", "<w:caps/>") + W.run(" and Quiet ones")))).words).toMatchObject({ same: true, differences: [] });
  });

  it.each(["dd/MM/yyyy", "dd MMM yyyy", "d MMMM yyyy", "do MMM yyyy", "MMM yyyy"])("sees a date that printed like %s", async (pattern) => {
    for (const field of [W.field("custom.signed", "Signed · " + pattern), W.field("custom.signed", "Signed", "", '<w:date><w:dateFormat w:val="' + pattern + '"/></w:date>')]) {
      const { codes, words } = await compare(W.p(W.run("On ") + field));
      expect(codes).toEqual(["date-format"]);
      expect(words).toMatchObject({ ran: true, same: false });
      expect(words.differences).toHaveLength(1);
    }
    const listed = await compare(W.repeat("repeat.directors", W.p(W.field("director.appointmentDate", "Since · " + pattern))));
    expect(listed.words.same).toBe(false);
  });

  it("a date that prints as Oakportal prints it is the same", async () => {
    const { codes, words } = await compare(W.p(W.field("custom.signed", "Signed · d MMM yyyy")) + W.repeat("repeat.directors", W.p(W.field("director.appointmentDate", "Since · d MMM yyyy"))));
    expect(codes).toEqual([]);
    expect(words).toMatchObject({ same: true, differences: [] });
  });
});
