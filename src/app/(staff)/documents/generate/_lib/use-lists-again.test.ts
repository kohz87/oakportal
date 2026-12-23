import { beforeEach, describe, expect, it, vi } from "vitest";

// React's state and effects by hand.
const react = vi.hoisted(() => ({ slot: undefined as unknown, deps: null as unknown[] | null, stop: undefined as undefined | (() => void) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: () => [react.slot ?? null, (value: unknown) => (react.slot = value)],
  useEffect: (effect: () => undefined | (() => void), deps: unknown[]) => {
    if (react.deps?.every((one, index) => one === deps[index])) return;
    react.stop?.();
    react.deps = deps;
    react.stop = effect();
  },
}));
const [loadSources, loadSections] = vi.hoisted(() => [vi.fn(), vi.fn()]);
vi.mock("../actions/load-company-sources-action", () => ({ loadCompanySourcesAction: loadSources }));
vi.mock("../actions/load-person-questions-action", () => ({ loadPersonQuestionsAction: loadSections }));

import { useCompanySources } from "./use-company-sources";
import { usePersonQuestions } from "./use-person-questions";

const useSources = (company: string, again: number) => {
  const { sources, loading } = useCompanySources(true, ["t"], [company], {}, again);
  return [sources, loading];
};
const useSections = (company: string, again: number) => {
  const { sections, loading } = usePersonQuestions(["t"], [company], again);
  return [sections, loading];
};

describe("the lists of people and fees", () => {
  beforeEach(() => {
    Object.assign(react, { slot: undefined, deps: null, stop: undefined });
    vi.clearAllMocks();
  });

  it.each([["sources", useSources, loadSources], ["sections", useSections, loadSections]] as const)("%s are read once more when told to, and the last ones stay until then", async (name, use, load) => {
    load.mockResolvedValueOnce({ ok: true, [name]: ["ZZ Tan"] }).mockResolvedValue({ ok: true, [name]: ["ZZ Tan", "ZZ Lim"] });
    use("a", 0);
    await Promise.resolve();
    expect(use("a", 0)).toEqual([["ZZ Tan"], false]);
    expect(use("a", 1)).toEqual([["ZZ Tan"], true]);
    await Promise.resolve();
    expect(use("a", 1)).toEqual([["ZZ Tan", "ZZ Lim"], false]);
    expect(load).toHaveBeenCalledTimes(2);
    // Never another company's.
    expect(use("b", 1)).toEqual([[], true]);
  });
});
