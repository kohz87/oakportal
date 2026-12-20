import { describe, expect, it } from "vitest";
import type { ResponseFilter } from "@/server/forms/responses/response-filter";
import { buildExportHref } from "./build-export-href";

const FILTER: ResponseFilter = { status: "reviewed", q: "mei", tags: ["VIP"], notTags: ["Spam"], from: "2026-12-01", to: "2026-12-10" };
const state = { filter: FILTER, ids: ["r1", "r2"], from: "", to: "", includeTags: [] as string[], excludeTags: [] as string[], drafts: false };
const query = (href: string) => new URLSearchParams(href.split("?")[1]);

describe("buildExportHref", () => {
  it("lets All ignore the page's filters but keep the dialog's own dates and tags", () => {
    const plain = query(buildExportHref("f1", { ...state, scope: "all" }));
    expect([...plain.keys()]).toEqual(["scope"]);
    const own = query(buildExportHref("f1", { ...state, scope: "all", from: "2026-01-01", includeTags: ["Gold"] }));
    expect(own.get("from")).toBe("2026-01-01");
    expect(own.getAll("tag")).toEqual(["Gold"]);
    expect(own.get("status")).toBeNull();
  });
  it("carries the page's filters for Current filters, and only ids for Selected", () => {
    const filtered = query(buildExportHref("f1", { ...state, scope: "filtered" }));
    expect(filtered.get("status")).toBe("reviewed");
    expect(filtered.get("q")).toBe("mei");
    expect(filtered.getAll("tag")).toEqual(["VIP"]);
    expect(filtered.get("from")).toBe("2026-12-01");
    const selected = query(buildExportHref("f1", { ...state, scope: "selected", drafts: true }));
    expect(selected.get("ids")).toBe("r1,r2");
    expect(selected.get("drafts")).toBeNull();
    expect(selected.get("status")).toBeNull();
  });
});
