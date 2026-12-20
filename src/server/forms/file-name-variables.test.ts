import { describe, expect, it } from "vitest";
import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "./file-name-variables";

describe("FILE_NAME_VARIABLES", () => {
  it("lists the six form-level names", () => {
    expect(FILE_NAME_VARIABLES.map((variable) => variable.name)).toEqual([
      "form_title",
      "form_slug",
      "submission_id",
      "datetime_stamp",
      "date_stamp",
      "time_stamp",
    ]);
  });

  it("uses lower case names with underscores only, unique, each with a description", () => {
    const names = FILE_NAME_VARIABLES.map((variable) => variable.name);
    for (const variable of FILE_NAME_VARIABLES) {
      expect(variable.name).toMatch(/^[a-z_]+$/);
      expect(variable.description.trim()).not.toBe("");
    }
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("UPLOAD_FILE_NAME_VARIABLES", () => {
  it("lists the six upload-only names", () => {
    expect(UPLOAD_FILE_NAME_VARIABLES.map((variable) => variable.name)).toEqual([
      "field_key",
      "upload_id",
      "original_filename",
      "original_basename",
      "original_extension",
      "file_index",
    ]);
  });

  it("uses unique lower case names with underscores only, each with a description", () => {
    const names = UPLOAD_FILE_NAME_VARIABLES.map((variable) => variable.name);
    for (const variable of UPLOAD_FILE_NAME_VARIABLES) {
      expect(variable.name).toMatch(/^[a-z_]+$/);
      expect(variable.description.trim()).not.toBe("");
    }
    expect(new Set(names).size).toBe(names.length);
  });
});
