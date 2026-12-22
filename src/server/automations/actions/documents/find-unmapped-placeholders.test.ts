import { describe, expect, it } from "vitest";
import { findUnmappedPlaceholders } from "./find-unmapped-placeholders";
import { parsePlaceholderSource } from "./parse-placeholder-source";
import { placeholderSourceText } from "./placeholder-source-text";
import { prepareDocumentSentence } from "./prepare-document-sentence";

describe("findUnmappedPlaceholders", () => {
  it("lists the needed keys with no source, once each", () => {
    expect(findUnmappedPlaceholders(["client_name", "address", "client_name"], ["address"])).toEqual(["client_name"]);
  });

  it("lists nothing when every key has a source", () => {
    expect(findUnmappedPlaceholders(["client_name"], ["client_name", "extra"])).toEqual([]);
  });
});

describe("placeholder source text", () => {
  it("reads the three forms and refuses anything else", () => {
    expect(parsePlaceholderSource("answer:client_name")).toEqual({ kind: "answer", key: "client_name" });
    expect(parsePlaceholderSource("const:ZZ UX TEST")).toEqual({ kind: "const", text: "ZZ UX TEST" });
    expect(parsePlaceholderSource("today")).toEqual({ kind: "today" });
    expect(parsePlaceholderSource("answer:")).toBeNull();
    expect(parsePlaceholderSource("const:")).toBeNull();
    expect(parsePlaceholderSource("email:someone")).toBeNull();
  });

  it("writes back the text it reads", () => {
    for (const text of ["answer:client_name", "const:ZZ UX TEST", "today"]) {
      expect(placeholderSourceText(parsePlaceholderSource(text)!)).toBe(text);
    }
  });
});

describe("the prepare-document sentence", () => {
  it("says the result is a draft a person checks and nothing is sent", () => {
    const sentence = prepareDocumentSentence(["ZZ UX TEST Letter"]);
    expect(sentence).toContain("ZZ UX TEST Letter");
    expect(sentence).toContain("draft");
    expect(sentence).toContain("Nothing is sent or finalised.");
  });
});
