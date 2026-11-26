import { describe, expect, it } from "vitest";
import { toFieldDefinitions } from "./to-field-definitions";

describe("toFieldDefinitions", () => {
  it("reads ENUM options and gives none to other types", () => {
    const fields = toFieldDefinitions([
      { key: "tier", type: "ENUM", validation: { options: ["A", "B", 3] } },
      { key: "dueDate", type: "DATE", validation: null },
    ]);
    expect(fields).toEqual([
      { key: "tier", type: "ENUM", options: ["A", "B"] },
      { key: "dueDate", type: "DATE", options: [] },
    ]);
  });
});
