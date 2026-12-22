import { describe, expect, it } from "vitest";
import { restoreDroppedErrorText } from "../../scripts/migration/repair/lib/restore-dropped-error-text";

describe("restoreDroppedErrorText", () => {
  it("never prints what a database error says, only its code", () => {
    const refused = Object.assign(new Error("Failing row contains (ZZ UX TEST private note)"), { code: "P2002" });
    const invalid = Object.assign(new Error("Argument body: ZZ UX TEST private note"), { name: "PrismaClientValidationError" });
    for (const err of [refused, invalid]) expect(restoreDroppedErrorText(err)).not.toContain("private note");
    expect(restoreDroppedErrorText(refused)).toContain("P2002");
  });
  it("prints the repair's own errors as they are", () => {
    expect(restoreDroppedErrorText(new Error("No workspace has that slug."))).toBe("No workspace has that slug.");
    expect(restoreDroppedErrorText("odd")).toBe("Repair failed");
  });
});
