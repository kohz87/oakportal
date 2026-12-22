import { describe, expect, it } from "vitest";
import { parseCompanySource } from "./parse-company-source";

describe("parseCompanySource", () => {
  it("reads each of the five forms", () => {
    expect(parseCompanySource("const:Made-up text")).toEqual({ kind: "const", text: "Made-up text" });
    expect(parseCompanySource("event:completedAt")).toEqual({ kind: "completedAt" });
    expect(parseCompanySource("envelopeField: Signer date ")).toEqual({ kind: "envelopeField", label: "Signer date" });
    expect(parseCompanySource("placeholder:company_ssic")).toEqual({ kind: "placeholder", key: "company_ssic" });
    expect(parseCompanySource("answer:uen_text")).toEqual({ kind: "answer", key: "uen_text" });
  });

  it("keeps any colons after the first one in a fixed text", () => {
    expect(parseCompanySource("const:a: b")).toEqual({ kind: "const", text: "a: b" });
  });

  it("refuses a blank value, an unknown kind, and a missing colon", () => {
    for (const text of ["", "const:", "const:   ", "const", "event:startedAt", "envelopeField:", "placeholder: ", "unknown:x", ":x"]) {
      expect(parseCompanySource(text), text).toBeNull();
    }
  });
});
