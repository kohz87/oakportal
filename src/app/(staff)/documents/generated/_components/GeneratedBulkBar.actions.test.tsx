import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GeneratedBulkBar } from "./GeneratedBulkBar";
import type { GeneratedRow } from "./GeneratedTable";

// No DOM here: React's state lives in slots the test keeps, and the component is called as a function to see what it would show.
const hooks = vi.hoisted(() => ({ state: [] as unknown[], s: 0 }));
const mocks = vi.hoisted(() => ({ toast: vi.fn(), bulk: vi.fn(), send: vi.fn(), zip: vi.fn(), discard: vi.fn(), push: vi.fn() }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = hooks.s++;
    if (!(index in hooks.state)) hooks.state[index] = initial;
    return [hooks.state[index], (value: unknown) => void (hooks.state[index] = value)];
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  unstable_rethrow: (err: unknown) => {
    if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
  },
}));
vi.mock("@/components/ui", () => ({
  BulkBar: () => null,
  Button: () => null,
  ConfirmDialog: () => null,
  Dialog: () => null,
  Field: () => null,
  TextArea: () => null,
  useToast: () => ({ toast: mocks.toast }),
}));
vi.mock("./BulkResultDialog", () => ({ BulkResultDialog: () => null }));
vi.mock("../actions/bulk-generated-action", () => ({ bulkGeneratedAction: mocks.bulk }));
vi.mock("../actions/discard-drafts-action", () => ({ discardDraftsAction: mocks.discard }));
vi.mock("../actions/send-generated-for-signing-action", () => ({ sendGeneratedForSigningAction: mocks.send }));
vi.mock("../_lib/download-generated-zip", () => ({ downloadGeneratedZip: mocks.zip }));

type AnyElement = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

const DRAFT_A = { id: "a", title: "ZZ UX TEST a", status: "DRAFT" } as GeneratedRow;
const FINAL_A = { id: "a", title: "ZZ UX TEST a", status: "FINALIZED" } as GeneratedRow;
const DRAFT_B = { id: "b", title: "ZZ UX TEST b", status: "DRAFT" } as GeneratedRow;
const FINAL_B = { id: "b", title: "ZZ UX TEST b", status: "FINALIZED" } as GeneratedRow;
const UNMADE_D = { id: "d", title: "ZZ UX TEST d", status: "DRAFT", step: 2 } as GeneratedRow;
const ARCHIVED_C = { id: "c", title: "ZZ UX TEST c", status: "ARCHIVED" } as GeneratedRow;

function mount(rows: GeneratedRow[], canCreate = true) {
  function elements(node: ReactNode): AnyElement[] {
    if (Array.isArray(node)) return node.flatMap(elements);
    if (!isValidElement(node)) return [];
    const element = node as AnyElement;
    return [element, ...elements(element.props.children)];
  }
  hooks.s = 0;
  const all = elements(GeneratedBulkBar({ rows, canCreate, canUpdate: true, canDelete: true, canSend: true, onDone: () => undefined, onClear: () => undefined }));
  return { all, button: (label: string) => all.find((element) => element.props.children === label && "disabled" in element.props) };
}

describe("GeneratedBulkBar actions", () => {
  beforeEach(() => {
    hooks.state = [];
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it.each([
    ["Archive", "bulk", DRAFT_A],
    ["Send for e-signing", "send", FINAL_A],
  ] as const)("frees the buttons and says so when %s cannot reach the server", async (label, name, ticked) => {
    mocks[name].mockRejectedValueOnce(new TypeError("fetch failed"));
    (mount([ticked]).button(label)!.props.onClick as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Couldn't reach the server. Try again."));
    await vi.waitFor(() => expect(mount([ticked]).button(label)!.props.disabled).toBe(false));
  });

  it("opens the wizard on the new envelope", async () => {
    mocks.send.mockResolvedValueOnce({ ok: true, envelopeId: "env 1" });
    (mount([FINAL_A]).button("Send for e-signing")!.props.onClick as () => void)();
    await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/documents/esigning/new?envelope=env%201&back=%2Fdocuments%2Fgenerated"));
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("counts only the drafts in the Finalise question", () => {
    const { all } = mount([DRAFT_A, FINAL_B, ARCHIVED_C]);
    expect(all.some((element) => element.props.title === "Finalise 1 document?")).toBe(true);
  });

  it("offers Send for e-signing only when a finalised document is ticked", () => {
    expect(mount([DRAFT_A]).button("Send for e-signing")).toBeUndefined();
    hooks.state = [];
    expect(mount([FINAL_A]).button("Send for e-signing")).toBeDefined();
  });

  it("discards only what has made nothing yet, and says what stays", async () => {
    mocks.discard.mockResolvedValueOnce({ ok: true, outcomes: [{ id: "d", title: "ZZ UX TEST d", outcome: "done", reason: null, link: null }] });
    const { all, button } = mount([FINAL_A, UNMADE_D]);
    expect(button("Discard 1 unfinished")).toBeDefined();
    expect(all.some((element) => element.props.children === "1 not generated yet: can only be discarded")).toBe(true);
    (all.find((element) => element.props.title === "Discard 1 draft?")!.props.onConfirm as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("1 discarded, 1 already made left as it is"));
    expect(mocks.discard).toHaveBeenCalledWith(["d"]);
    expect(mocks.bulk).not.toHaveBeenCalled();
  });

  it("never sends a generation that has made nothing yet to an action for documents, and says it was left out", async () => {
    mocks.bulk.mockResolvedValueOnce({ ok: true, outcomes: [{ id: "a", title: "ZZ UX TEST a", outcome: "done", reason: null, link: null }] });
    (mount([FINAL_A, UNMADE_D]).button("Archive")!.props.onClick as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("1 archived, 1 not generated yet left out"));
    expect(mocks.bulk).toHaveBeenCalledWith(expect.objectContaining({ documentIds: ["a"] }));
    mocks.zip.mockResolvedValueOnce({ ok: true, skipped: [], more: 0 });
    hooks.state = [];
    (mount([FINAL_A, UNMADE_D]).button("Download")!.props.onClick as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("1 downloaded, 1 left out"));
    expect(mocks.zip).toHaveBeenCalledWith(["a"]);
  });

  it("offers nothing but Discard and Clear for generations that have made nothing yet", () => {
    const { all } = mount([UNMADE_D, { ...UNMADE_D, id: "e" }]);
    const words = all.filter((element) => "disabled" in element.props).map((element) => element.props.children);
    expect(words).toEqual(["Discard 2 unfinished", "Clear"]);
  });

  // The server refuses it (delete-wizard-draft.ts), so the button only led to an error.
  it("offers no Discard to a person who may not make documents, and says that those rows are left out", () => {
    const { all, button } = mount([FINAL_A, UNMADE_D], false);
    expect(button("Discard 1 unfinished")).toBeUndefined();
    expect(all.some((element) => element.props.children === "1 not generated yet: left out")).toBe(true);
  });

  // Regression: "Delete" and "Discard draft" stood side by side, both red.
  it("has one red button, and its words say which rows it takes", () => {
    const { all, button } = mount([FINAL_A, UNMADE_D]);
    expect(all.filter((element) => element.props.variant === "danger" && "disabled" in element.props).map((element) => element.props.children)).toEqual(["Delete 1 document"]);
    expect(button("Discard 1 unfinished")!.props.variant).not.toBe("danger");
  });

  it("says why each document was left out of the zip", async () => {
    mocks.zip.mockResolvedValueOnce({ ok: true, skipped: [{ id: "b", reason: "It has no PDF yet." }], more: 0 });
    (mount([FINAL_A, DRAFT_B]).button("Download")!.props.onClick as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("1 downloaded, 1 left out"));
    const result = mount([FINAL_A, DRAFT_B]).all.find((element) => "outcomes" in element.props);
    expect(result!.props.outcomes).toMatchObject([{ id: "b", reason: "It has no PDF yet." }]);
  });
});
