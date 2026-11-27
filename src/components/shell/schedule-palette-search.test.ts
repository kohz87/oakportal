import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { schedulePaletteSearch } from "./schedule-palette-search";

type Items = { id: string; label: string; href: string }[];

function deferred() {
  let resolve!: (items: Items) => void;
  const promise = new Promise<Items>((r) => (resolve = r));
  return { promise, resolve };
}

describe("schedulePaletteSearch", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("drops a slow answer for an older query once a newer one was scheduled", async () => {
    const slow = deferred();
    const fast = deferred();
    const search = vi.fn((q: string) => (q === "Kop" ? slow.promise : fast.promise));
    const seen: string[] = [];
    const onResult = (q: string) => seen.push(q);

    const cancelOld = schedulePaletteSearch("Kop", search, 10, onResult);
    await vi.advanceTimersByTimeAsync(10);
    cancelOld();
    schedulePaletteSearch("Kopi", search, 10, onResult);
    await vi.advanceTimersByTimeAsync(10);
    fast.resolve([{ id: "a", label: "Kopi Lane Holdings", href: "/x" }]);
    await vi.advanceTimersByTimeAsync(0);
    slow.resolve([{ id: "b", label: "Kopitiam", href: "/y" }]);
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual(["Kopi"]);
  });

  it("never calls the search when cancelled before the pause ends", async () => {
    const search = vi.fn(async () => []);
    schedulePaletteSearch("Ko", search, 10, () => {})();
    await vi.advanceTimersByTimeAsync(50);
    expect(search).not.toHaveBeenCalled();
  });
});
