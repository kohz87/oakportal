import { describe, expect, it } from "vitest";
import { ACCEPTED_UPLOAD_TYPES } from "./accepted-upload-types";
import { FORM_UPLOAD_TYPES } from "./form-upload-types";

describe("FORM_UPLOAD_TYPES", () => {
  it("has the five default types as today's accepted list", () => {
    const defaults = FORM_UPLOAD_TYPES.filter((type) => type.byDefault).map((type) => type.mime);
    expect([...defaults].sort()).toEqual([...ACCEPTED_UPLOAD_TYPES].sort());
  });

  it("has no duplicate mime type or alias", () => {
    const names = FORM_UPLOAD_TYPES.flatMap((type) => [type.mime, ...type.aliases]);
    expect(new Set(names).size).toBe(names.length);
  });
});
