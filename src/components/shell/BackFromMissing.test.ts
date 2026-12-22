import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const hooks = vi.hoisted(() => ({ effects: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useEffect: (effect: () => void) => void hooks.effects.push(effect),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/contacts/p1" }));

import { BackLink } from "@/components/ui/BackLink";
import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { writeTrail } from "@/lib/surface/back-trail/write-trail";
import StaffNotFound from "@/app/(staff)/not-found";
import { BackFromMissing } from "./BackFromMissing";

afterEach(() => vi.unstubAllGlobals());

describe("the not-found page", () => {
  it("has a Back button", () => {
    const children = (StaffNotFound() as ReactElement<{ children: ReactElement[] }>).props.children;
    expect(JSON.stringify(children.map((child) => (child?.type as { name?: string })?.name))).toContain("BackFromMissing");
    expect((BackFromMissing() as ReactElement).type).toBe(BackLink);
  });

  it("takes the missing page out of the trail", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
    writeTrail("u1:ws1", [{ path: "/contacts", query: "page=3", scroll: 0 }, { path: "/contacts/p1", query: "", scroll: 0 }]);
    BackFromMissing();
    hooks.effects.splice(0).forEach((effect) => effect());
    expect(readTrail("u1:ws1").map((e) => e.path)).toEqual(["/contacts"]);
  });
});
