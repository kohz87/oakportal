import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchSharePointLibraryAction } from "../../actions/search-sharepoint-library-action";
import { useLibrarySearch } from "./use-library-search";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
// Unlike the shared stand-in, this effect also runs the last clean-up, so a timer that was replaced never fires.
vi.mock("react", async (original) => {
  const react = (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots);
  return {
    ...react,
    useEffect: (effect: () => void | (() => void), deps: unknown[]) => {
      const index = slots.next++;
      const last = slots.values[index] as { deps: unknown[]; clean?: () => void } | undefined;
      if (last && deps.every((value, at) => Object.is(value, last.deps[at]))) return;
      last?.clean?.();
      slots.values[index] = { deps, clean: effect() || undefined };
    },
  };
});
vi.mock("../../actions/search-sharepoint-library-action", () => ({
  searchSharePointLibraryAction: vi.fn(async () => ({ ok: true, search: { hits: Array.from({ length: 23 }, (_, n) => ({ id: "h" + (n + 1), name: "ZZ UX TEST Kopi", linkable: true, linked: false, path: "Clients" })), truncated: false } })),
}));

describe("useLibrarySearch", () => {
  const use = () => {
    slots.next = 0;
    return useLibrarySearch("c1");
  };

  beforeEach(() => {
    vi.useFakeTimers();
    slots.values.length = 0;
    vi.clearAllMocks();
  });
  afterEach(() => vi.useRealTimers());

  it("waits for typing, then turns pages of the matches it has without searching again", async () => {
    use().setQuery("deed");
    use();
    await vi.advanceTimersByTimeAsync(299);
    expect(searchSharePointLibraryAction).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(use().hits).toHaveLength(10);
    use().setPage(3);
    use();
    await vi.advanceTimersByTimeAsync(1000);
    expect(use().hits.map((hit) => hit.id)).toEqual(["h21", "h22", "h23"]);
    expect(use()).toMatchObject({ total: 23, page: 3 });
    expect(searchSharePointLibraryAction).toHaveBeenCalledTimes(1);
    // Another text is another search, from page 1.
    use().setQuery("deeds");
    use();
    await vi.advanceTimersByTimeAsync(300);
    expect(use().page).toBe(1);
    expect(searchSharePointLibraryAction).toHaveBeenCalledTimes(2);
  });
});
