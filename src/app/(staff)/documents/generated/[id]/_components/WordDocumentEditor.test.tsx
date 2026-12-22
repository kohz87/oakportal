import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WordDocumentEditor } from "./WordDocumentEditor";

// No DOM here: React's state lives in slots the test keeps, and the component is called as a function to see what it would show.
const hooks = vi.hoisted(() => ({ state: [] as unknown[], refs: [] as { current: unknown }[], s: 0, r: 0 }));
const mocks = vi.hoisted(() => ({ toast: vi.fn(), save: vi.fn() }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = hooks.s++;
    if (!(index in hooks.state)) hooks.state[index] = initial;
    return [hooks.state[index], (value: unknown) => void (hooks.state[index] = value)];
  },
  useRef: (initial: unknown) => (hooks.refs[hooks.r++] ??= { current: initial }),
  useEffect: () => undefined,
}));
vi.mock("@docx-editor.dev/core/styles/editor.css", () => ({}));
vi.mock("@docx-editor.dev/react", () => ({
  DocxEditor: () => null,
  DocxEditorMenu: { File: () => null, Save: () => null, PageSetup: () => null, Open: () => null, ExportPdf: () => null, Print: () => null },
}));
vi.mock("@/components/shell/use-theme", () => ({ useTheme: () => ({ theme: "dark" }) }));
vi.mock("@/components/ui", () => ({ Button: () => null, UnsavedChangesGuard: () => null, useToast: () => ({ toast: mocks.toast }) }));
vi.mock("./EditorSaveBar", () => ({ EditorSaveBar: () => null }));
vi.mock("../actions/save-word-content-action", () => ({ saveWordContentAction: mocks.save }));

type AnyElement = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

function mount() {
  function elements(node: ReactNode): AnyElement[] {
    if (Array.isArray(node)) return node.flatMap(elements);
    if (!isValidElement(node)) return [];
    const element = node as AnyElement;
    return [element, ...elements(element.props.children)];
  }
  hooks.s = 0;
  hooks.r = 0;
  const all = elements(WordDocumentEditor({ documentId: "d1", revision: 1, title: "ZZ UX TEST Letter" }));
  return {
    elements,
    editor: all.find((element) => "document" in element.props)!,
    guard: all.find((element) => "saveFirst" in element.props)!,
    bar: all.find((element) => "onSave" in element.props && "dirty" in element.props)!,
  };
}

describe("WordDocumentEditor", () => {
  beforeEach(() => {
    hooks.state = [new ArrayBuffer(4)];
    hooks.refs = [{ current: { save: async () => new ArrayBuffer(4) } }];
    mocks.toast.mockReset();
    mocks.save.mockReset();
  });

  it("offers only Save and Page setup in the File menu, and does not open other files", () => {
    const { editor, elements } = mount();
    expect(editor.props.title).toBe("ZZ UX TEST Letter");
    const menu = editor.props.menu as { children: AnyElement };
    expect(menu.children.props.preset).toBe(false);
    const rows = elements(menu.children.props.children).map((row) => (row.type as { name: string }).name);
    expect(rows).toEqual(["Save", "PageSetup"]);
    expect(editor.props.onOpen).toBeTypeOf("function");
  });

  it("sends the latest revision through the first onSave the editor was given", async () => {
    mocks.save.mockResolvedValueOnce({ ok: true, revision: 2, hasPdf: true }).mockResolvedValueOnce({ ok: true, revision: 3, hasPdf: true });
    const first = mount().editor.props.onSave as () => void;
    first();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledTimes(1));
    mount();
    first();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledTimes(2));
    expect(mocks.save.mock.calls.map(([data]) => (data as FormData).get("revision"))).toEqual(["1", "2"]);
  });

  it("keeps an edit made while the file was being produced as unsaved", async () => {
    let produce: (buffer: ArrayBuffer) => void = () => undefined;
    hooks.refs = [{ current: { save: () => new Promise<ArrayBuffer>((resolve) => (produce = resolve)) } }];
    mocks.save.mockResolvedValueOnce({ ok: true, revision: 2, hasPdf: true });
    const { editor, bar } = mount();
    (editor.props.onReady as () => void)();
    (bar.props.onSave as () => void)();
    (editor.props.onChange as () => void)();
    produce(new ArrayBuffer(4));
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Document saved. The PDF was printed again."));
    expect(mount().bar.props.dirty).toBe(true);
  });

  it("enables Save again and says so when the server cannot be reached", async () => {
    mocks.save.mockRejectedValueOnce(new TypeError("fetch failed"));
    (mount().bar.props.onSave as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Couldn't reach the server. Try again."));
    expect(mount().bar.props.pending).toBe(false);
    // And the next try goes through.
    mocks.save.mockResolvedValueOnce({ ok: true, revision: 2, hasPdf: true });
    (mount().bar.props.onSave as () => void)();
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith("Document saved. The PDF was printed again."));
  });

  it("History saves first, and is followed only when everything on screen was saved", async () => {
    const leave = () => (mount().guard.props.saveFirst as () => Promise<boolean>)();
    mocks.save.mockResolvedValueOnce({ ok: true, revision: 2, hasPdf: true });
    expect(await leave()).toBe(true);
    mocks.save.mockResolvedValueOnce({ ok: false, error: "ZZ refused" });
    expect(await leave()).toBe(false);
    expect(mocks.toast).toHaveBeenLastCalledWith("ZZ refused");
    // Typed while saving: not saved, so not left behind.
    mocks.save.mockImplementationOnce(async () => {
      const { editor } = mount();
      (editor.props.onReady as () => void)();
      (editor.props.onChange as () => void)();
      return { ok: true, revision: 3, hasPdf: true };
    });
    expect(await leave()).toBe(false);
  });
});
