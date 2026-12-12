import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PartialEditor } from "./PartialEditor";

// A useState harness, so the editor can be called as a plain function and re-rendered after a setState during render.
const store = vi.hoisted(() => ({ slots: [] as unknown[], i: 0 }));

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
  useActionState: () => [{}, () => undefined],
}));

vi.mock("@/components/editor/RichEditor", async () => {
  const { createElement } = await import("react");
  return { RichEditor: () => createElement("div", { "data-editor": "" }) };
});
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
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} />);
      expect(html.indexOf('role="status"')).toBeGreaterThan(-1);
      expect(html.indexOf('role="status"')).toBeLessThan(html.indexOf("data-editor"));
    });

    it("takes no room for the status before a save, and keeps it ready to announce", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} />);
      expect(html).not.toContain("tpl-save-row");
      expect(html).toMatch(/class="sr-only"><span class="tpl-status" role="status">/);
    });
  });

  describe("PartialEditor starts from the wording it holds", () => {
    it("puts the published wording into the hidden field", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(published)} partials={[]} hasDraft={false} />);
      const value = /name="contentJson" value="([^"]*)"/.exec(html)?.[1] ?? "";
      expect(value).toContain("Kopi Lane confidentiality wording.");
    });

    it("posts an empty field when there is no wording", () => {
      const html = renderToStaticMarkup(<PartialEditor partial={partialOf(null)} partials={[]} hasDraft={false} />);
      expect(/name="contentJson" value="([^"]*)"/.exec(html)?.[1]).toBe("");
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
