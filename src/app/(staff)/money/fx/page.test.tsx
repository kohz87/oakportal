import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageHead, Pager, TableToolbar } from "@/components/ui";
import { findElement } from "../../../../../tests/helpers/find-element";
import { RateFilters } from "./_components/RateFilters";
import { SYNC_UNAVAILABLE_REASON } from "./_components/SyncButtons";
import Page from "./page";

const state = vi.hoisted(() => ({ latest: null as string | null, list: vi.fn<(...args: unknown[]) => Promise<unknown[]>>(async () => []), all: 0 }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/fx/list-rates", () => ({ listRates: state.list, RATES_PAGE_SIZE: 50 }));
vi.mock("@/server/fx/count-rates", () => ({ countRates: async () => ({ all: state.all, latest: 0 }) }));
vi.mock("@/server/fx/load-rate-freshness", () => ({ loadRateFreshness: async () => ({ latestMasDayKey: state.latest, lastImportedAt: null }) }));

// The page is awaited and inspected, never rendered: the client components inside it stay as elements.
const tree = (params: Record<string, string> = {}) => Page({ searchParams: Promise.resolve(params) });

describe("Exchange rates page", () => {
  beforeEach(() => {
    state.latest = null;
    state.all = 0;
    state.list.mockClear();
  });

  it("keeps Filters off the page head", async () => {
    const node = await tree();
    expect(findElement(findElement<{ actions: unknown }>(node, PageHead)!.props.actions, RateFilters)).toBeNull();
  });

  it("puts Filters on the table toolbar", async () => {
    const node = await tree();
    expect(findElement(findElement<{ more: unknown }>(node, TableToolbar)!.props.more, RateFilters)).not.toBeNull();
  });

  it("does not repeat the sync note when there are no MAS rates", async () => {
    state.latest = null;
    expect(findElement(await tree(), "p")).toBeNull();
  });

  it("shows the sync note under the title when there are MAS rates", async () => {
    state.latest = "2026-11-30";
    const note = findElement<{ className: string; children: string }>(await tree(), "p")!;
    expect(note.props.className).toBe("foot-note");
    expect(note.props.children).toBe(SYNC_UNAVAILABLE_REASON);
  });

  it("asks for the page and the sort, and keeps the sort in the pager links", async () => {
    state.all = 120;
    const node = await tree({ page: "2", sort: "rate", dir: "desc" });
    expect(state.list).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ page: 2, sort: "rate", dir: "desc" }));
    const pager = findElement<{ page: number; total: number; baseHref: string }>(node, Pager)!;
    expect(pager.props.page).toBe(2);
    expect(pager.props.total).toBe(120);
    expect(pager.props.baseHref).toContain("sort=rate");
    expect(pager.props.baseHref).toContain("dir=desc");
  });
});
