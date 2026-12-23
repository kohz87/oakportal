import { Editor } from "@tiptap/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { selectedAgreement } from "@/components/editor/selected-agreement";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { TextInput } from "@/components/ui";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { AgreementSettings } from "./AgreementSettings";

const hooks = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const { mockReactHooks } = await import("../../../../../../../tests/helpers/mock-react-hooks");
  return mockReactHooks(await original<typeof import("react")>(), hooks);
});

const cell = (text: string) => ({ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const FEES: AgreementPrints = { part: "fees", rows: [{ part: "once", row: { type: "tableRow", content: [cell("ZZ Work"), cell("ZZ Amount"), cell("ZZ Note")] } }] };

describe("the wording of an agreement block, in its settings", () => {
  beforeEach(() => {
    hooks.values = [];
  });
  const open = () => {
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "a", "on"), content: [{ type: OAK_AGREEMENT, attrs: { prints: FEES } }] }] } });
    editor.commands.setNodeSelection(1);
    // Only state is used without a page; the panel sends its changes to the view.
    const panel = { state: editor.state, view: { dispatch: (tr: typeof editor.state.tr) => void (panel.state = panel.state.apply(tr)) } };
    const boxes = () => {
      hooks.next = 0;
      const drawn = AgreementSettings({ editor: panel as never, agreement: selectedAgreement(panel.state)! });
      return findElements(drawn, (element) => element.type === TextInput).map((element) => element.props as { value: string; onChange: (event: object) => void });
    };
    const type = (index: number, value: string) => boxes()[index]!.onChange({ target: { value } });
    return { panel, boxes, type, stored: () => JSON.stringify(selectedAgreement(panel.state)!.prints) };
  };

  it("is in the text with every letter, without leaving the box", () => {
    const { type, boxes, stored } = open();
    type(0, "ZZ Services");
    expect(boxes().map((box) => box.value)).toEqual(["ZZ Services", "ZZ Amount", "ZZ Note"]);
    expect(stored()).toContain("ZZ Services");
  });

  it("an emptied box stays, so the boxes after it keep their place and the keyboard with them", () => {
    const { type, boxes, stored } = open();
    type(0, "");
    expect(boxes().map((box) => box.value)).toEqual(["", "ZZ Amount", "ZZ Note"]);
    expect(stored()).not.toContain("ZZ Work");
    type(1, "ZZ Fee");
    type(0, "ZZ Job");
    expect(boxes().map((box) => box.value)).toEqual(["ZZ Job", "ZZ Fee", "ZZ Note"]);
    expect(JSON.parse(stored())).toEqual({ part: "fees", rows: [{ part: "once", row: { type: "tableRow", content: [cell("ZZ Job"), cell("ZZ Fee"), cell("ZZ Note")] } }] });
  });

  it("shows what something else made of the block", () => {
    const { panel, type, boxes } = open();
    type(0, "");
    panel.state = panel.state.apply(panel.state.tr.setNodeAttribute(1, "prints", FEES));
    expect(boxes().map((box) => box.value)).toEqual(["ZZ Work", "ZZ Amount", "ZZ Note"]);
  });
});
