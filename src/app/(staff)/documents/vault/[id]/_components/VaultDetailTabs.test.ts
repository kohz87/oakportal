import type { ReactElement, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ value: undefined as unknown, effects: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useState: (initial: unknown) => [(hooks.value ??= initial), (next: unknown) => void (hooks.value = next)],
  useEffect: (effect: () => void) => void hooks.effects.push(effect),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/documents/vault/d1" }));

import { VaultDetailTabs } from "./VaultDetailTabs";

const items = [{ value: "details", label: "Details" }, { value: "signing", label: "Signing" }];
const draw = (list = items) => {
  VaultDetailTabs({ items: list, panels: {} });
  hooks.effects.splice(0).forEach((effect) => effect());
  const tree = VaultDetailTabs({ items: list, panels: {} }) as ReactElement<{ children: ReactNode[] }>;
  return tree.props.children[0] as ReactElement<{ value: string; onChange: (value: string) => void }>;
};

afterEach(() => vi.unstubAllGlobals());

describe("a vault document's side tab", () => {
  it("is as it was left, and falls back to the first when it is no longer offered", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
    draw().props.onChange("signing");
    hooks.value = undefined;
    expect(draw().props.value).toBe("signing");
    expect(draw(items.slice(0, 1)).props.value).toBe("details");
  });
});
