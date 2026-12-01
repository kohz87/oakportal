import { describe, expect, it } from "vitest";
import { buildVaultHref } from "./vault-href";
import { readVaultListParams } from "./read-vault-list-params";

describe("readVaultListParams and buildVaultHref", () => {
  it("reads defaults from an empty URL and leaves them out of the address", () => {
    const params = readVaultListParams({});
    expect(params).toEqual({ view: "queue", status: "all", category: "", companyId: "", q: "", folder: "" });
    expect(buildVaultHref(params)).toBe("/documents/vault");
  });

  it("drops unknown statuses and categories and keeps the rest", () => {
    const params = readVaultListParams({ status: "bogus", category: "NOT_A_CATEGORY", q: "  two years  ", view: "search" });
    expect(params.status).toBe("all");
    expect(params.category).toBe("");
    expect(buildVaultHref(params)).toBe("/documents/vault?view=search&q=two+years");
  });

  it("replaces one filter and keeps the others", () => {
    const params = readVaultListParams({ status: "review", companyId: "c1", category: "CONTRACTS" });
    expect(buildVaultHref(params, { status: "duplicates" })).toBe(
      "/documents/vault?status=duplicates&category=CONTRACTS&companyId=c1",
    );
  });

  it("keeps the sort in every link, in both directions", () => {
    const params = readVaultListParams({ sort: "companyName", dir: "desc", status: "review" });
    expect(params.sort).toEqual({ key: "companyName", dir: "desc" });
    expect(buildVaultHref(params, { status: "failed" })).toBe("/documents/vault?status=failed&sort=companyName&dir=desc");
    expect(buildVaultHref(readVaultListParams({ sort: "category" }))).toBe("/documents/vault?sort=category");
    expect(readVaultListParams({ sort: "amount" }).sort).toBeUndefined();
  });
});
