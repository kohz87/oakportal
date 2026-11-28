// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { describe, expect, it } from "vitest";
import { buildPermissionMatrix } from "./build-permission-matrix";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";

describe("buildPermissionMatrix", () => {
  it("has one row per resource with a flag for each of the five actions", () => {
    const rows = buildPermissionMatrix(new Set());
    expect(rows).toHaveLength(PERMISSION_RESOURCES.length);
    expect(Object.keys(rows[0]!.grants).sort()).toEqual(["APPROVE", "CREATE", "DELETE", "READ", "UPDATE"]);
    expect(rows.every((row) => Object.values(row.grants).every((flag) => flag === false))).toBe(true);
  });

  it("marks exactly the granted cells", () => {
    const rows = buildPermissionMatrix(new Set(["companies:READ", "forms:APPROVE"]));
    const companies = rows.find((row) => row.resource === "companies")!;
    const forms = rows.find((row) => row.resource === "forms")!;
    expect(companies.grants.READ).toBe(true);
    expect(companies.grants.UPDATE).toBe(false);
    expect(forms.grants.APPROVE).toBe(true);
    expect(rows.filter((row) => Object.values(row.grants).some(Boolean))).toHaveLength(2);
  });
});
