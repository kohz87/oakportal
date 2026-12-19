import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";
import { InlineSearch } from "@/components/ui";
import { findElement } from "../../../../../tests/helpers/find-element";
import { EsigningQueueTable } from "./_components/EsigningQueueTable";
import Page from "./page";

const seen = vi.hoisted(() => ({ newHref: "", fails: null as Error | null, rows: [] as object[], refused: "", input: null as Record<string, unknown> | null }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), unstable_rethrow: () => {}, usePathname: () => "/documents/esigning", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1", userId: "u1" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, area: string) => area !== seen.refused }));
vi.mock("@/server/esigning/list-envelopes", () => ({
  listEnvelopes: async (_ctx: unknown, input: Record<string, unknown>) => {
    seen.input = input;
    if (seen.fails) throw seen.fails;
    return { rows: seen.rows, counts: {}, total: seen.rows.length, pageSize: 25 };
  },
}));
vi.mock("../../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));
vi.mock("../../companies/_lib/load-if-permitted", () => ({ loadIfPermitted: async () => null }));
vi.mock("./_components/SharePointFilingCard", () => ({ SharePointFilingCard: () => null }));
vi.mock("./_components/EsigningCards", () => ({ EsigningCards: () => null }));
vi.mock("./_components/EsigningQueueTable", () => ({ EsigningQueueTable: () => null }));
vi.mock("./_components/EsigningTabs", () => ({ EsigningTabs: () => null }));
vi.mock("./_components/EsigningMoreMenu", () => ({ EsigningMoreMenu: () => null }));
vi.mock("./_components/EsigningViewToggle", () => ({ EsigningViewToggle: () => null }));
vi.mock("./_components/EsigningDropStrip", () => ({
  EsigningDropStrip: ({ newHref }: { newHref: string }) => {
    seen.newHref = newHref;
    return null;
  },
}));

describe("the e-signing list's ways into the wizard", () => {
  it("bring Cancel back to the same view of the list", async () => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q: "loan" }) }));
    const href = "/documents/esigning/new?back=%2Fdocuments%2Fesigning%3Fq%3Dloan";
    expect(html).toContain('href="' + href + '"');
    expect(seen.newHref).toBe(href);
  });
});

describe("the Company search on the e-signing list", () => {
  it("hands the company text to the list as its own filter, apart from the main search", async () => {
    await Page({ searchParams: Promise.resolve({ q: "loan", company: " ZZ UX TEST " }) });
    expect(seen.input).toMatchObject({ q: "loan", companyName: "ZZ UX TEST" });
    await Page({ searchParams: Promise.resolve({}) });
    expect(seen.input).toMatchObject({ q: null, companyName: null });
  });

  it("draws two search boxes next to each other: the main one and one for the company", async () => {
    const tree = await Page({ searchParams: Promise.resolve({}) });
    const search = findElement<{ search: React.ReactElement }>(tree, EsigningQueueTable)!.props.search;
    const html = renderToStaticMarkup(search);
    expect(html).toContain("esg-search-pair");
    const boxes: { param?: string; placeholder?: string }[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object" || !("props" in node)) return;
      const element = node as React.ReactElement<{ children?: unknown; param?: string; placeholder?: string }>;
      if (element.type === InlineSearch) boxes.push(element.props);
      walk(element.props.children);
    };
    walk(search);
    expect(boxes.map((box) => box.param ?? "q")).toEqual(["q", "company"]);
    expect(boxes[1]!.placeholder).toBe("Search company");
  });
});

describe("the e-signing list when it cannot be loaded", () => {
  const open = () => Page({ searchParams: Promise.resolve({}) });

  it("says so and offers Try again", async () => {
    seen.fails = new Error("database away");
    const html = renderToStaticMarkup(await open());
    seen.fails = null;
    expect(html).toContain("We could not load the envelopes.");
    expect(html).toContain("Try again");
  });

  it("leaves a refusal of permission to the app", async () => {
    seen.fails = new PermissionError();
    await expect(open()).rejects.toBeInstanceOf(PermissionError);
    seen.fails = null;
  });
});

describe("a draft on the list", () => {
  // The rows the page hands to the table, for a person refused one permission area.
  const rowsWithout = async (area: string) => {
    seen.rows = [{ id: "e1", title: "Lantern pack", status: "DRAFT", documentCount: 0, followUp: null }];
    seen.refused = area;
    const tree = await Page({ searchParams: Promise.resolve({}) });
    seen.rows = [];
    seen.refused = "";
    return findElement<{ rows: { opensWizard: boolean; action: string }[] }>(tree, EsigningQueueTable)!.props.rows;
  };

  it("opens the wizard for someone who can edit and load its pickers, and the envelope page otherwise", async () => {
    expect((await rowsWithout(""))[0]).toMatchObject({ opensWizard: true, action: "continue" });
    for (const area of ["esigning", "vault", "generation"]) {
      expect((await rowsWithout(area))[0]).toMatchObject({ opensWizard: false, action: "view" });
    }
  });
});
