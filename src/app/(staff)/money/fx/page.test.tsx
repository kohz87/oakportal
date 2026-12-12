import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageHead, TableToolbar } from "@/components/ui";
import { findElement } from "../../../../../tests/helpers/find-element";
import { RateFilters } from "./_components/RateFilters";
import { SYNC_UNAVAILABLE_REASON } from "./_components/SyncButtons";
import Page from "./page";

const state = vi.hoisted(() => ({ latest: null as string | null }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/server/fx/list-rates", () => ({ listRates: async () => [], RATES_LIST_LIMIT: 500 }));
vi.mock("@/server/fx/count-rates", () => ({ countRates: async () => ({ all: 0, latest: 0 }) }));
vi.mock("@/server/fx/load-rate-freshness", () => ({ loadRateFreshness: async () => ({ latestMasDayKey: state.latest, lastImportedAt: null }) }));

// The page is awaited and inspected, never rendered: the client components inside it stay as elements.
const tree = () => Page({ searchParams: Promise.resolve({}) });

describe("Exchange rates page", () => {
  beforeEach(() => {
    state.latest = null;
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
});
