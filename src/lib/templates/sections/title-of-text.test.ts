import { describe, expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { titleOfText } from "./title-of-text";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });

describe("titleOfText", () => {
  it("is the first words, cut between words and never in the middle of an emoji", () => {
    expect(titleOfText([{ type: "paragraph" }, line("ZZ  {{company.name}} minutes")])).toBe("ZZ Company name minutes");
    expect(titleOfText([line("The directors of the company named above hereby resolve as follows on this day")])).toBe("The directors of the company named above hereby resolve as");
    const long = titleOfText([line("x".repeat(59) + "🌳" + "y".repeat(20))]);
    expect(long).toBe("x".repeat(59));
    expect(titleOfText([line("x".repeat(58) + " 🌳🌳")])).toBe("x".repeat(58));
  });

  it("names a date line, a note on the signature page and signature blocks for what they are", () => {
    expect(titleOfText([line("Dated {{resolution.date}}")])).toBe("Date line");
    expect(titleOfText([line("Date: ____________")])).toBe("Date line");
    expect(titleOfText([line("[The rest of this page is left blank. Signature page follows.]")])).toBe("Signature page note");
    expect(titleOfText([{ type: "paragraph" }, { type: "oakSignature", attrs: { role: "Director", fields: [] } }])).toBe("Signatures");
    // More than a date is text like any other.
    expect(titleOfText([line("Dated accounts are laid before the meeting")])).toBe("Dated accounts are laid before the meeting");
    expect(titleOfText([line("Dated today"), line("ZZ more")])).toBe("Dated today");
  });

  it("is empty for a text that says nothing by itself", () => {
    expect(titleOfText([line("{{> zz_lib}}"), { type: "paragraph" }])).toBe("");
  });
});
