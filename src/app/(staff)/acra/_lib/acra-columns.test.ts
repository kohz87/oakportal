import { describe, expect, it } from "vitest";
import { ACRA_SORT_KEYS } from "@/server/acra/acra-sort-keys";
import { ACRA_COLUMN_DEFS } from "./acra-columns";

describe("the ACRA columns", () => {
  it("sort on the server exactly when they are stored columns, the calculated FYE being the one that is not", () => {
    const sortable = ACRA_COLUMN_DEFS.filter((column) => column.sortable !== false).map((column) => column.key);
    expect([...sortable].sort()).toEqual([...ACRA_SORT_KEYS].sort());
    expect(ACRA_COLUMN_DEFS.find((column) => column.key === "fye")?.sortable).toBe(false);
  });

  // Regression: Level and Officers are stored as text, so a sort put 10 before 2.
  it("does not sort the number columns that are stored as text", () => {
    for (const key of ["levelNo", "noOfOfficers"]) {
      expect(ACRA_COLUMN_DEFS.find((column) => column.key === key)?.sortable).toBe(false);
      expect(ACRA_SORT_KEYS).not.toContain(key);
    }
  });
});
