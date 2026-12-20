import { describe, expect, it } from "vitest";
import { responseNameVariables } from "./response-name-variables";

const base = { formTitle: "ZZ Form", formSlug: "zz-form", submissionId: "abc", submittedAt: new Date("2026-12-01T02:00:00Z") };

describe("responseNameVariables", () => {
  it("never puts a drawn signature's image data into a name", () => {
    const variables = responseNameVariables({ ...base, answers: { sign: "data:image/png;base64,iVBORw0KGgo=", name: "Mei Ling Tan" } });
    expect(variables.sign).toBe("");
    expect(variables.name).toBe("Mei Ling Tan");
  });
  it("reads the submit time in Singapore time", () => {
    expect(responseNameVariables({ ...base, answers: {} }).date_stamp).toBe("1 Dec 26");
  });
});
