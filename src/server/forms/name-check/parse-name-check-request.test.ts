import { describe, expect, it } from "vitest";
import { parseNameCheckRequest } from "./parse-name-check-request";

describe("parseNameCheckRequest", () => {
  it("reads the question key and the trimmed name", () => {
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: "company_name", name: "  ZZUXTEST  " }))).toEqual({ fieldKey: "company_name", name: "ZZUXTEST" });
  });

  it("needs a name of two characters at least, and at most 300", () => {
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: "k", name: "Z" }))).toBeNull();
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: "k", name: "ZZ" }))).not.toBeNull();
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: "k", name: "Z".repeat(300) }))).not.toBeNull();
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: "k", name: "Z".repeat(301) }))).toBeNull();
  });

  it("refuses text that is not JSON, a missing key, or a key that is not text", () => {
    expect(parseNameCheckRequest("name=ZZUXTEST")).toBeNull();
    expect(parseNameCheckRequest(JSON.stringify({ name: "ZZUXTEST" }))).toBeNull();
    expect(parseNameCheckRequest(JSON.stringify({ fieldKey: 5, name: "ZZUXTEST" }))).toBeNull();
    expect(parseNameCheckRequest("null")).toBeNull();
  });
});
