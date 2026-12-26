import { describe, expect, it } from "vitest";
import { firstWords } from "./first-words";

const doc = (...lines: string[]) => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] })) });

describe("firstWords", () => {
  it("leaves out the name, says fields by name and ends at a whole word", () => {
    expect(firstWords(doc("BANK ACCOUNT", "", "that {{company.name}} open an  account"), "Bank account")).toBe("that Company name open an account");
    expect(firstWords(doc("one two three four"), "", 9)).toBe("one two…");
    expect(firstWords(doc("x".repeat(9) + "🌳🌳"), "", 10)).toBe("x".repeat(9) + "…");
    expect(firstWords(doc("{{> zz_lib}}", ""), "ZZ")).toBe("");
  });
});
