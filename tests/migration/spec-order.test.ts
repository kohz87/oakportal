import { describe, expect, it } from "vitest";
import { TARGET_RELATIONS } from "../../scripts/migration/migrate/source-map/target-relations";
import { allTableSpecs } from "../../scripts/migration/verify/specs/all-table-specs";

// A row is skipped when a table it links to has not been copied yet, so every table must come after the tables it links to.
// Links the importer handles another way are not checked: to the table itself, to a person, set by a rule, or set later.
describe("import order", () => {
  it("copies no table before a table it links to", () => {
    const specs = allTableSpecs();
    const first = new Map<string, number>();
    specs.forEach((s, i) => {
      if (!first.has(s.spec.target)) first.set(s.spec.target, i);
    });
    const early: string[] = [];
    specs.forEach((s, i) => {
      const byRule = new Set((s.spec.rules ?? []).map((r) => r.to));
      for (const [field, parent] of Object.entries(TARGET_RELATIONS[s.spec.target] ?? {})) {
        const at = first.get(parent);
        if (at === undefined || parent === s.spec.target || parent === "User") continue;
        if (byRule.has(field) || s.spec.deferParents?.includes(field)) continue;
        if (at > i) early.push(`${s.spec.target}.${field} is copied before ${parent}`);
      }
    });
    expect(early).toEqual([]);
  });
});
