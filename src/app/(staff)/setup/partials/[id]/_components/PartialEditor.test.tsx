import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { PartialEditor } from "./PartialEditor";
import { PublishDialog } from "./PublishDialog";

// A useState harness, so the editor can be called as a plain function and re-rendered after a setState during render.
const store = vi.hoisted(() => ({ slots: [] as unknown[], i: 0, state: {} as Record<string, unknown>, pending: false, sent: [] as unknown[] }));

vi.mock("react", async (orig) => ({
  ...(await orig<typeof import("react")>()),
  useState: (init: unknown) => {
    const n = store.i++;
    if (!(n in store.slots)) store.slots[n] = typeof init === "function" ? (init as () => unknown)() : init;
    return [
      store.slots[n],
      (v: unknown) => {
        store.slots[n] = typeof v === "function" ? (v as (prev: unknown) => unknown)(store.slots[n]) : v;
      },
    ];
  },
  useActionState: () => [store.state, (data: unknown) => store.sent.push(data), store.pending],
  startTransition: (run: () => void) => run(),
}));

vi.mock("@/components/editor/RichEditor", async () => {
  const { createElement } = await import("react");
  return { RichEditor: () => createElement("div", { "data-editor": "" }) };
});
vi.mock("@/components/ui/UnsavedChangesGuard", () => ({ UnsavedChangesGuard: () => null }));
vi.mock("../actions/save-partial-action", () => ({ savePartialAction: async () => ({}) }));

// The helpers live inside one describe so that the file declares no top-level functions (check:one-function).
describe("PartialEditor", () => {
  const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
  const published = doc("Kopi Lane confidentiality wording.");
  const partialOf = (contentJson: unknown) => ({
    id: "p1",
    name: "confidentiality",
    displayName: "Confidentiality",
    description: null,
    category: "AGREEMENT",
    contentJson,
  });

  describe("PartialEditor puts the save result where it is seen", () => {
    it("shows the status line before the editor, so it is not hidden behind the bottom bar", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} version={4} draftSavedAt={null} />);
      expect(html.indexOf('role="status"')).toBeGreaterThan(-1);
      expect(html.indexOf('role="status"')).toBeLessThan(html.indexOf("data-editor"));
    });

    it("takes no room for the status before a save, and keeps it ready to announce", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} version={4} draftSavedAt={null} />);
      expect(html).not.toContain("tpl-save-row");
      expect(html).toMatch(/class="sr-only"><span class="tpl-status" role="status">/);
    });
  });

  describe("PartialEditor starts from the wording it holds", () => {
    it("puts the published wording into the hidden field", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} version={4} draftSavedAt={null} />);
      const value = /name="contentJson" value="([^"]*)"/.exec(html)?.[1] ?? "";
      expect(value).toContain("Kopi Lane confidentiality wording.");
    });

    it("posts an empty field when there is no wording", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(null)} partials={[]} hasDraft={false} version={4} draftSavedAt={null} />);
      expect(/name="contentJson" value="([^"]*)"/.exec(html)?.[1]).toBe("");
    });
  });

  describe("PartialEditor sends what the page loaded with", () => {
    it("carries the published version and the draft's save time as hidden fields", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft version={7} draftSavedAt="2026-12-12T01:02:03.000Z" />);
      expect(html).toMatch(/name="seenVersion" value="7"/);
      expect(html).toMatch(/name="seenDraftAt" value="2026-12-12T01:02:03.000Z"/);
    });

    it("sends an empty draft time when there is no draft", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} version={4} draftSavedAt={null} />);
      expect(html).toMatch(/name="seenDraftAt" value=""/);
    });
  });

  describe("PartialEditor keeps the token of the wording it holds", () => {
    beforeEach(() => {
      store.slots.length = 0;
      store.state = {};
    });

    // The hidden field's value in a rendered tree.
    function fieldValue(node: unknown, name: string): string | undefined {
      if (Array.isArray(node)) {
        for (const child of node) {
          const hit = fieldValue(child, name);
          if (hit !== undefined) return hit;
        }
        return undefined;
      }
      if (!node || typeof node !== "object" || !("props" in node)) return undefined;
      const props = (node as { props: Record<string, unknown> }).props;
      if (props.name === name) return String(props.value);
      return fieldValue(props.children, name);
    }

    function renderWith(version: number, draftSavedAt: string | null, hasDraft: boolean) {
      store.i = 0;
      return PartialEditor({ partial: partialOf(published), partials: [], hasDraft, version, draftSavedAt, children: null } as never);
    }

    it("keeps the old token when the page refreshes with a colleague's newer version", () => {
      renderWith(4, null, false);
      const after = renderWith(5, null, false);
      expect(fieldValue(after, "seenVersion")).toBe("4");
    });

    it("keeps the old token when the page refreshes with a colleague's newer draft", () => {
      renderWith(4, null, true);
      const after = renderWith(4, "2026-12-12T02:00:00.000Z", true);
      expect(fieldValue(after, "seenDraftAt")).toBe("");
    });

    it("moves the token on after this form's own save", () => {
      renderWith(4, null, false);
      store.state = { ok: true, seen: { version: 5, draftSavedAt: null } };
      renderWith(4, null, false);
      expect(fieldValue(renderWith(5, null, false), "seenVersion")).toBe("5");
    });

    it("takes the token from the page together with the wording when a draft goes", () => {
      renderWith(4, "2026-12-12T01:00:00.000Z", true);
      renderWith(5, null, false);
      expect(fieldValue(renderWith(5, null, false), "seenVersion")).toBe("5");
    });
  });

  describe("PartialEditor does not start a second save while one is running", () => {
    beforeEach(() => {
      store.slots.length = 0;
      store.i = 0;
    });

    // The form element's onSubmit in a rendered tree.
    function submitHandler(node: unknown): ((event: { preventDefault: () => void }) => void) | undefined {
      if (Array.isArray(node)) {
        for (const child of node) {
          const hit = submitHandler(child);
          if (hit) return hit;
        }
        return undefined;
      }
      if (!node || typeof node !== "object" || !("props" in node)) return undefined;
      const props = (node as { props: Record<string, unknown> }).props;
      if (typeof props.onSubmit === "function") return props.onSubmit as never;
      return submitHandler(props.children);
    }

    function submitWhile(pending: boolean): boolean {
      store.pending = pending;
      store.i = 0;
      const tree = PartialEditor({ partial: partialOf(published), partials: [], hasDraft: false, version: 4, draftSavedAt: null, children: null } as never);
      let prevented = false;
      submitHandler(tree)?.({ preventDefault: () => { prevented = true; } });
      store.pending = false;
      return prevented;
    }

    it("blocks a submit while a save is pending", () => {
      expect(submitWhile(true)).toBe(true);
    });

    it("lets a submit through when nothing is pending", () => {
      expect(submitWhile(false)).toBe(false);
    });
  });

  describe("PartialEditor names every template a change reaches before publishing", () => {
    const usedIn = [{ id: "t1", name: "ZZ Notice" }, { id: "t2", name: "ZZ Minutes" }];
    const draw = () => {
      store.i = 0;
      return PartialEditor({ partial: partialOf(published), partials: [], usedIn, hasDraft: false, version: 4, draftSavedAt: null, children: null });
    };
    const dialog = () => findElements(draw(), (element) => element.type === PublishDialog)[0]!.props;
    const submit = (intent: string) => {
      const preventDefault = vi.fn();
      const form = findElements(draw(), (element) => element.type === "form")[0]!;
      (form.props.onSubmit as (event: unknown) => void)({ preventDefault, currentTarget: { intent } });
      return preventDefault.mock.calls.length > 0;
    };
    beforeEach(() => {
      store.slots.length = 0;
      store.sent.length = 0;
      store.state = {};
      vi.stubGlobal("FormData", class { constructor(readonly form: Record<string, string>) {} get(name: string) { return this.form[name] ?? null; } });
    });
    afterEach(() => vi.unstubAllGlobals());

    it("waits for the person to agree, then sends what was submitted, once", () => {
      expect(submit("publish")).toBe(true);
      expect(dialog()).toMatchObject({ open: true, templates: usedIn });
      expect(store.sent).toEqual([]);
      dialog().onConfirm();
      expect(store.sent).toEqual([{ form: { intent: "publish" } }]);
      expect(dialog().open).toBe(false);
    });

    it("sends nothing when the person keeps the clause as it is, and a draft is never asked about", () => {
      submit("publish");
      dialog().onCancel();
      expect(dialog().open).toBe(false);
      expect(submit("draft")).toBe(false);
      expect(dialog().open).toBe(false);
      expect(store.sent).toEqual([]);
    });
  });

  describe("PartialEditor after a draft is discarded", () => {
    beforeEach(() => {
      store.slots.length = 0;
      store.i = 0;
    });

    // The value of the hidden contentJson field in a rendered tree.
    function contentJsonValue(node: unknown): string | undefined {
      if (Array.isArray(node)) {
        for (const child of node) {
          const hit = contentJsonValue(child);
          if (hit !== undefined) return hit;
        }
        return undefined;
      }
      if (!node || typeof node !== "object" || !("props" in node)) return undefined;
      const props = (node as { props: Record<string, unknown> }).props;
      if (props.name === "contentJson") return String(props.value);
      return contentJsonValue(props.children);
    }

    it("shows the published wording, not the discarded draft, once the draft is gone", () => {
      const draft = doc("Draft wording.");
      // Each call is one render. The editor resets while rendering, so the render after the reset shows the reset state.
      store.i = 0;
      PartialEditor({ partial: partialOf(draft), partials: [], hasDraft: true, children: null } as never);
      store.i = 0;
      PartialEditor({ partial: partialOf(published), partials: [], hasDraft: false, children: null } as never);
      store.i = 0;
      const tree = PartialEditor({ partial: partialOf(published), partials: [], hasDraft: false, children: null } as never);
      const value = contentJsonValue(tree) ?? "";
      expect(value).toContain("Kopi Lane confidentiality wording.");
      expect(value).not.toContain("Draft wording.");
    });
  });
});
