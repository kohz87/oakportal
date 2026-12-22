import type { ReactElement, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useState: () => [true, () => undefined],
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: seen.push }) }));
vi.mock("@/components/ui", () => ({ Button: () => null, useToast: () => ({ toast: () => undefined }) }));
vi.mock("./MergeCompareDialog", () => ({ MergeCompareDialog: () => null }));

import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { writeTrail } from "@/lib/surface/back-trail/write-trail";
import { MergeDuplicateButton } from "./MergeDuplicateButton";

afterEach(() => vi.unstubAllGlobals());

describe("merging a contact", () => {
  it.each([
    ["forgets this page when the other record is kept", "p2", ["/contacts"]],
    ["keeps this page when this record is kept", "p1", ["/contacts", "/contacts/p1"]],
  ])("%s", (_label, kept, paths) => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
    writeTrail("u1:ws1", [{ path: "/contacts", query: "page=3", scroll: 0 }, { path: "/contacts/p1", query: "", scroll: 0 }]);
    const tree = MergeDuplicateButton({ masterContactId: "p1", masterName: "ZZ UX TEST A", sourceContactId: "p2", sourceName: "ZZ UX TEST B", matchingReasons: [] }) as ReactElement<{ children: ReactNode[] }>;
    const dialog = tree.props.children[1] as ReactElement<{ onMerged: (id: string) => void }>;
    dialog.props.onMerged(kept);
    expect(readTrail("u1:ws1").map((e) => e.path)).toEqual(paths);
  });
});
