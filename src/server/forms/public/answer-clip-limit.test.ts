import { describe, expect, it } from "vitest";
import { SIGNATURE_IMAGE_MAX_CHARACTERS } from "@/lib/forms/signature-image";
import { CHOICE_CLIP_LIMIT, answerClipLimit } from "./answer-clip-limit";
import { readPostedChoice } from "./read-posted-choice";

describe("answerClipLimit", () => {
  it("is one over the short text limit", () => {
    expect(answerClipLimit({ type: "SHORT_TEXT" } as never)).toBe(501);
  });

  it("is one over the long text limit", () => {
    expect(answerClipLimit({ type: "LONG_TEXT" } as never)).toBe(20001);
  });

  it("does not cut a choice at the typed-text limit", () => {
    for (const type of ["DROPDOWN", "SINGLE_CHOICE", "MULTIPLE_CHOICE"]) expect(answerClipLimit({ type } as never)).toBeGreaterThan(5000);
  });

  it("uses the signature image cap for a signature", () => {
    expect(answerClipLimit({ type: "SIGNATURE" } as never)).toBe(SIGNATURE_IMAGE_MAX_CHARACTERS);
  });

  it("reads a 5,000-character choice in full, and one over it still reaches the check", () => {
    const long = "x".repeat(5000);
    const form = new FormData();
    form.set("answer:pick", long + "y");
    const read = readPostedChoice(form, { key: "pick", type: "SINGLE_CHOICE", options: [] });
    expect(JSON.stringify(read).length).toBeGreaterThan(5000);
    expect(CHOICE_CLIP_LIMIT).toBe(5001);
  });
});
