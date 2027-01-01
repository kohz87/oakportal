import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentEditor } from "./DocumentEditor";

// No DOM here: React's state lives in slots the test keeps, and the component is called as a function to see what it would show.
const hooks = vi.hoisted(() => ({ state: [] as unknown[], refs: [] as { current: unknown }[], s: 0, r: 0, save: null as unknown, type: null as unknown }));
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
  useActionState: (action: unknown) => {
    hooks.save = action;
    return [null, () => undefined, false];
  },
}));
vi.mock("@tiptap/react", () => ({
  EditorContent: () => null,
  useEditor: (options: { onUpdate: unknown }) => {
    hooks.type = options.onUpdate;
    return null;
  },
}));
vi.mock("@/components/editor/editor-extensions", () => ({ buildEditorExtensions: () => [] }));
vi.mock("@/components/editor/EditorToolbar", () => ({ EditorToolbar: () => null }));
vi.mock("@/components/ui", () => ({ UnsavedChangesGuard: () => null, useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/app/(staff)/_shared/use-saved-toast", () => ({ useSavedToast: () => undefined }));
vi.mock("./EditorSaveBar", () => ({ EditorSaveBar: () => null }));
vi.mock("../actions/save-document-content-action", () => ({ saveDocumentContentAction: mocks.save }));

type AnyElement = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

describe("DocumentEditor", () => {
  const elements = (node: ReactNode): AnyElement[] => {
    if (Array.isArray(node)) return node.flatMap(elements);
    return isValidElement(node) ? [node as AnyElement, ...elements((node as AnyElement).props.children)] : [];
  };
  const draw = () => {
    hooks.s = 0;
    hooks.r = 0;
    return elements(DocumentEditor({ title: "ZZ Letter", documentId: "d1", revision: 1, initialHtml: "<p>ZZ</p>" }));
  };
  const type = (html: string) => (hooks.type as (event: object) => void)({ editor: { getHTML: () => html } });
  const guard = () => draw().find((element) => "saveFirst" in element.props)!;
  // Chooses History. The form then submits the text on screen, as the browser would.
  const leave = () => {
    const all = draw();
    const html = String(all.find((element) => element.props.name === "html")!.props.value);
    const form = hooks.refs.find((ref) => ref.current && typeof ref.current === "object" && "requestSubmit" in ref.current)!;
    form.current = {
      requestSubmit: () => {
        const data = new FormData();
        data.set("html", html);
        void (hooks.save as (previous: null, data: FormData) => Promise<unknown>)(null, data).catch(() => undefined);
      },
    };
    return (all.find((element) => "saveFirst" in element.props)!.props.saveFirst as () => Promise<boolean>)();
  };

  beforeEach(() => {
    Object.assign(hooks, { state: [], refs: [] });
    mocks.toast.mockReset();
    mocks.save.mockReset();
    draw();
    // The form is the last ref the editor takes.
    hooks.refs.at(-1)!.current = { requestSubmit: () => undefined };
    type("<p>ZZ changed</p>");
  });

  it("History saves the text first, and is followed once it is saved", async () => {
    expect(guard().props.dirty).toBe(true);
    mocks.save.mockResolvedValueOnce({ ok: true, revision: 2 });
    expect(await leave()).toBe(true);
    expect(guard().props.dirty).toBe(false);
  });

  it("stays when the save is refused or fails, with the text still unsaved", async () => {
    mocks.save.mockResolvedValueOnce({ ok: false, error: "ZZ refused" });
    expect(await leave()).toBe(false);
    mocks.save.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await leave()).toBe(false);
    expect(guard().props.dirty).toBe(true);
  });

  it("stays and says so when more was typed while the text was saving", async () => {
    mocks.save.mockImplementationOnce(async () => {
      type("<p>ZZ changed more</p>");
      return { ok: true, revision: 2 };
    });
    expect(await leave()).toBe(false);
    expect(mocks.toast).toHaveBeenCalledWith("You typed more while the text was saving. Try again to save that too.");
    expect(guard().props.dirty).toBe(true);
  });
});
