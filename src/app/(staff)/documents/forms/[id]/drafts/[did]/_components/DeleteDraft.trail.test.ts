import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ run: null as null | Promise<unknown> }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => "u1:ws1",
  useState: (initial: unknown) => [initial, () => undefined],
  useTransition: () => [false, (work: () => Promise<unknown>) => void (seen.run = work())],
}));
vi.mock("../actions/delete-form-draft-action", () => ({ deleteFormDraftAction: async () => ({ ok: true }) }));
vi.mock("@/components/ui", () => ({ ConfirmDialog: () => null, Field: () => null, TextArea: () => null }));
vi.mock("@/app/(staff)/_shared/run-confirmed-action", () => ({
  runConfirmedAction: async (action: (s: null, d: FormData) => Promise<{ ok: boolean }>, data: FormData) => {
    await action(null, data);
    return null;
  },
}));
vi.mock("@/app/(staff)/_shared/ConfirmActionButton", () => ({ ConfirmActionButton: () => null }));

import { readTrail } from "@/lib/surface/back-trail/read-trail";
import { writeTrail } from "@/lib/surface/back-trail/write-trail";
import { DeleteDraftButton } from "./DeleteDraftButton";
import { DeleteDraftDialog } from "./DeleteDraftDialog";

const paths = () => readTrail("u1:ws1").map((e) => e.path);

function start(): void {
  const store = new Map<string, string>();
  vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
  writeTrail("u1:ws1", [{ path: "/documents/forms/f1", query: "tab=drafts", scroll: 0 }, { path: "/documents/forms/f1/drafts/d1", query: "", scroll: 0 }]);
}

afterEach(() => vi.unstubAllGlobals());

describe("deleting a saved draft", () => {
  it("takes its page out of the Back trail, from the draft's page", async () => {
    start();
    const tree = DeleteDraftButton({ formId: "f1", draftId: "d1", backToList: true }) as ReactElement<{ action: (s: null, d: FormData) => Promise<unknown> }>;
    await tree.props.action(null, new FormData());
    expect(paths()).toEqual(["/documents/forms/f1"]);
  });
  it("takes its page out of the Back trail, from the drafts table", async () => {
    start();
    const tree = DeleteDraftDialog({ formId: "f1", draftId: "d1", open: true, onClose: () => undefined }) as ReactElement<{ onConfirm: () => void }>;
    tree.props.onConfirm();
    await seen.run;
    expect(paths()).toEqual(["/documents/forms/f1"]);
  });
});
