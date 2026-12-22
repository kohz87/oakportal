import type { ReactElement, ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ action: null as null | ((prev: null, data: FormData) => Promise<unknown>) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useState: (initial: unknown) => [initial, () => undefined],
  useActionState: (action: (prev: null, data: FormData) => Promise<unknown>) => {
    seen.action = action;
    return [null, () => undefined, false];
  },
}));
vi.mock("../actions/delete-response-action", () => ({ deleteResponseAction: async () => null }));

import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { writeTrail } from "@/lib/surface/back-trail/write-trail";
import { ResponseDeleteButton } from "./ResponseDeleteButton";

afterEach(() => vi.unstubAllGlobals());

describe("deleting a response", () => {
  it("takes its page out of the Back trail", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
    writeTrail("u1:ws1", [{ path: "/documents/forms", query: "", scroll: 0 }, { path: "/documents/forms/f1/responses/r1", query: "", scroll: 0 }]);
    ResponseDeleteButton({ formId: "f1", submissionId: "r1" }) as ReactElement<{ children: ReactNode }>;
    await seen.action?.(null, new FormData());
    expect(readTrail("u1:ws1").map((e) => e.path)).toEqual(["/documents/forms"]);
  });
});
