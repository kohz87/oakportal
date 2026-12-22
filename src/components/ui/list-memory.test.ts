import { afterEach, describe, expect, it, vi } from "vitest";

// There is no DOM renderer here, so this runs a hook the way React does: state by call order, effects after each
// render when their inputs change, and another render while a state changed.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], at: 0, dirty: false, effects: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = hooks.at++;
    if (!(at in hooks.slots)) hooks.slots[at] = initial;
    return [hooks.slots[at], (next: unknown) => { if (!Object.is(next, hooks.slots[at])) { hooks.slots[at] = next; hooks.dirty = true; } }];
  },
  useEffect: (effect: () => void, deps: unknown[]) => {
    const at = hooks.at++;
    const before = hooks.slots[at] as unknown[] | undefined;
    if (!before || deps.some((dep, i) => !Object.is(dep, before[i]))) hooks.effects.push(effect);
    hooks.slots[at] = deps;
  },
}));

import { writeBackArrival } from "@/lib/surface/back-trail/write-back-arrival";
import { usePagedRows } from "./use-paged-rows";
import { useTabMemory } from "./use-tab-memory";

const rows = Array.from({ length: 200 }, (_, n) => n);

// The shape of a list page: a category kept by useTabMemory, then the pages of what it leaves.
function useList() {
  const [category, setCategory] = useTabMemory<string>("u1:ws1:/x:category", "all");
  const paged = usePagedRows(rows, ["row", "rows"], category, 50, false, "u1:ws1:/x:page");
  const pager = paged.pager as { props: { page: number; onPage: (page: number) => void } };
  return { category, setCategory, page: pager.props.page, goTo: pager.props.onPage };
}

function render() {
  let result!: ReturnType<typeof useList>;
  do {
    hooks.at = 0;
    hooks.dirty = false;
    // eslint-disable-next-line react-hooks/rules-of-hooks -- the harness is the renderer here.
    result = useList();
    hooks.effects.splice(0).forEach((effect) => effect());
  } while (hooks.dirty);
  return result;
}

// Leaving the page and coming back: the page's own state is gone, the tab's storage stays.
function open(byBack = true) {
  writeBackArrival(byBack ? "u1:ws1:/x" : null);
  hooks.slots = [];
  return render();
}

function fakeSession() {
  const store = new Map<string, string>();
  vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } });
}

afterEach(() => vi.unstubAllGlobals());

describe("a list's page and category, after Back", () => {
  it("are as they were left", () => {
    fakeSession();
    open().setCategory("Letters");
    render().goTo(3);
    render();
    expect(open()).toMatchObject({ category: "Letters", page: 3 });
  });

  it("does not bring back an old page after the category changed and changed back", () => {
    fakeSession();
    open().goTo(3);
    render().setCategory("Letters");
    render().setCategory("all");
    expect(render().page).toBe(1);
    expect(open()).toMatchObject({ category: "all", page: 1 });
  });

  it("starts at page 1 when opened any other way, and the old page does not return later", () => {
    fakeSession();
    open().goTo(3);
    render();
    expect(open(false).page).toBe(1);
    // A record opened from page 1, then Back.
    expect(open().page).toBe(1);
  });
});
