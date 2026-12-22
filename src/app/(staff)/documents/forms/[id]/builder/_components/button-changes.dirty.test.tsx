import { beforeEach, describe, expect, it, vi } from "vitest";
import { DIALOG_DIRTY_EVENT } from "@/components/ui/mark-dialog-dirty";
import type { EditableField } from "../_lib/editable-field";
import { FaqItemsEditor } from "./FaqItemsEditor";
import { FaqSettingsFields } from "./FaqSettingsFields";
import { FieldChoiceSettings } from "./FieldChoiceSettings";
import { FieldConditionsEditor } from "./FieldConditionsEditor";
import { FieldOptionEditor } from "./FieldOptionEditor";
import { FieldSetupFields } from "./FieldSetupFields";

// Changes made only with buttons send no input event, so each editor must tell the drawer itself. The components are called as
// plain functions (hooks stubbed) around a stand-in root element. Made-up names only.
const page = vi.hoisted(() => ({ dispatch: vi.fn() }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [typeof value === "function" ? (value as () => unknown)() : value, () => {}],
  useRef: () => ({ current: { dispatchEvent: page.dispatch } }),
  useEffect: () => {},
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

describe("button-only changes in the question drawer", () => {
  // Helpers live inside describe: the one-function check counts top-level functions in .tsx test files.
  type Element = { type: unknown; props: Record<string, unknown> };
  const all = (node: unknown): Element[] => {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object" || !("props" in node)) return [];
    const element = node as Element;
    return [element, ...all(element.props.children)];
  };
  const press = (tree: unknown, match: (element: Element) => boolean, prop: string, value?: unknown) => {
    const found = all(tree).find(match);
    expect(found).toBeDefined();
    (found!.props[prop] as (value?: unknown) => void)(value);
  };
  const told = () => page.dispatch.mock.calls.filter(([event]) => (event as Event).type === DIALOG_DIRTY_EVENT && (event as Event).bubbles).length;
  const says = (words: string) => (element: Element) => element.props.children === words;

  beforeEach(() => page.dispatch.mockClear());

  const rule = { fieldKey: "zz_a", operator: "equals", value: "Yes" };
  const field = { id: "f1", key: "zz_t", type: "SHORT_TEXT", conditionRaw: { logic: "and", rules: [rule] }, ruleUneditable: false } as unknown as EditableField;
  const editor = () => FieldConditionsEditor({ field, earlierFields: [{ key: "zz_a", label: "ZZ UX TEST question" }], formId: "form-1" });

  it.each(["onRemove", "onLogic"])("conditions: a group's %s tells the drawer", (prop) => {
    press(editor(), (element) => typeof element.props.onLogic === "function", prop, "or");
    expect(told()).toBe(1);
  });

  it("conditions: removing one condition tells the drawer", () => {
    press(editor(), (element) => typeof element.props.ruleNumber === "number", "onRemove");
    expect(told()).toBe(1);
  });

  it("conditions: Clear all conditions tells the drawer", () => {
    press(editor(), says("Clear all conditions"), "onClick");
    expect(told()).toBe(1);
  });

  it("FAQ settings: choosing which items are open tells the drawer", () => {
    const faq = { defaultState: "collapsed" as const, search: true, mainToggle: false, mainExpanded: false, items: [] };
    press(FaqSettingsFields({ faq, update: vi.fn() }), (element) => element.props.label === "Items when the form opens", "onChange", "expanded");
    expect(told()).toBe(1);
  });

  it.each(["Move down", "Remove", "Add item"])("FAQ items: %s tells the drawer", (words) => {
    const items = [
      { id: "a", header: "ZZ UX TEST one", bodyHtml: "<p>a</p>" },
      { id: "b", header: "ZZ UX TEST two", bodyHtml: "<p>b</p>" },
    ];
    const onItems = vi.fn();
    press(FaqItemsEditor({ items, onItems }), (element) => [element.props.children].flat().includes(words), "onClick");
    expect(onItems).toHaveBeenCalledOnce();
    expect(told()).toBe(1);
  });

  it("setup: choosing how the help opens tells the drawer", () => {
    const setup = { type: "SHORT_TEXT", hint: "", placeholder: "", helpTooltip: { enabled: true, mode: "hover", text: "" }, key: "zz_t" };
    const tree = FieldSetupFields({ setup: setup as never, update: vi.fn(), field, keyUsers: [], typeChoices: [], hasAnswers: false });
    press(tree, (element) => element.props.label === "How the help opens", "onChange", "inline");
    expect(told()).toBe(1);
  });

  it("choice settings: choosing how choices show tells the drawer", () => {
    const tree = FieldChoiceSettings({ field: { type: "SINGLE_CHOICE", choiceLayout: "list", choiceInlineRight: false, choiceMinSelected: null, choiceAllowCustom: false } });
    press(tree, (element) => element.props.label === "Show choices as", "onChange", "row");
    expect(told()).toBe(1);
  });

  const option = (id: string) => ({ rowId: id, origin: id, originValue: id, label: "ZZ UX TEST " + id, children: [] });
  const choices = () => FieldOptionEditor({ field: { type: "SINGLE_CHOICE", optionDrafts: [option("a"), option("b")] as never, linkedPreset: null } });
  const row = (element: Element) => typeof element.props.onMove === "function";

  it.each(["onMove", "onRemove", "onPasteLines", "onChange"])("choices: a row's %s tells the drawer", (prop) => {
    const found = all(choices()).find(row)!;
    const call = found.props[prop] as (...args: unknown[]) => void;
    if (prop === "onMove") call(0, 1);
    else if (prop === "onPasteLines") call(["ZZ UX TEST c"]);
    else if (prop === "onChange") call(option("a"));
    else call();
    expect(told()).toBe(1);
  });

  it("choices: Add choice tells the drawer", () => {
    press(choices(), says("Add choice"), "onClick");
    expect(told()).toBe(1);
  });
});
