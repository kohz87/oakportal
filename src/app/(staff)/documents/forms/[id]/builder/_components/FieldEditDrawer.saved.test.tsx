import { describe, expect, it, vi } from "vitest";
import { Drawer } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";
import { FieldEditDrawer } from "./FieldEditDrawer";
import { FieldEditForm } from "./FieldEditForm";

// The drawer is called as a plain function (its hooks are stubbed), so the element tree it returns can be read without a page.
// Made-up question names only.
const hooks = vi.hoisted(() => ({ saved: vi.fn(), state: { ok: true } as unknown }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [value, () => {}],
  useRef: (value: unknown = null) => ({ current: value }),
  useActionState: () => [hooks.state, () => {}, false],
}));
vi.mock("@/app/(staff)/_shared/use-saved-toast", () => ({ useSavedToast: hooks.saved }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/save-form-field-action", () => ({ saveFormFieldAction: vi.fn() }));
vi.mock("../actions/move-form-field-action", () => ({ moveFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-form-field-action", () => ({ removeFormFieldAction: vi.fn() }));
vi.mock("../actions/save-repeat-section-action", () => ({ saveRepeatSectionAction: vi.fn() }));
vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

describe("FieldEditDrawer after a save", () => {
  // Helpers live inside describe: the one-function check counts top-level functions in .tsx test files.
  const walk = (node: unknown, visit: (element: { type: unknown; props: Record<string, unknown> }) => void): void => {
    if (Array.isArray(node)) {
      for (const child of node) walk(child, visit);
      return;
    }
    if (!node || typeof node !== "object" || !("props" in node)) return;
    const element = node as { type: unknown; props: Record<string, unknown> };
    visit(element);
    walk(element.props.children, visit);
  };
  const findAll = (tree: unknown, match: (element: { type: unknown; props: Record<string, unknown> }) => boolean) => {
    const found: { type: unknown; props: Record<string, unknown> }[] = [];
    walk(tree, (element) => {
      if (match(element)) found.push(element);
    });
    return found;
  };

  const onClose = vi.fn();
  const base = { open: true, onClose, formId: "form-1", earlierFields: [], allFields: [], hasAnswers: false, presets: [], isFirst: false, isLast: false };
  const question = { id: "q1", key: "dob", label: "Date of birth", type: "DATE", isRequired: true, choices: [], mapTo: null, presetId: null, linkedPresetId: null, optionDrafts: null, choiceSettings: null, condition: null, conditionRaw: null, conditionUnsupported: false, ruleSummary: null, setup: null, inputType: null, rules: null } as unknown as EditableField;
  const repeatStart = { ...question, id: "rs", key: "directors", label: "Directors", type: "PAGE_BREAK", inputType: "repeat_start", repeat: { settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null }, members: [] } } as unknown as EditableField;

  it("passes the saved toast a ref to the wrapper around the form, so the saved event reaches the drawer", () => {
    hooks.saved.mockClear();
    const tree = FieldEditDrawer({ ...base, field: question });
    const ref = hooks.saved.mock.calls[0]?.[2];
    expect(ref).toBeDefined();
    const wrapper = findAll(tree, (element) => element.props.ref === ref);
    expect(wrapper).toHaveLength(1);
    expect(findAll(wrapper, (element) => element.type === FieldEditForm)).toHaveLength(1);
  });

  it("uses the standard X on a question, not a Close button that drops the discard question", () => {
    const tree = FieldEditDrawer({ ...base, field: question });
    expect(findAll(tree, (element) => element.type === Drawer && element.props.hideClose === true)).toHaveLength(0);
    expect(findAll(tree, (element) => element.type === "button" && element.props.onClick === onClose)).toHaveLength(0);
  });

  it("uses the standard X on a repeating section's marker too", () => {
    const tree = FieldEditDrawer({ ...base, field: repeatStart });
    expect(findAll(tree, (element) => element.type === Drawer && element.props.hideClose === true)).toHaveLength(0);
    expect(findAll(tree, (element) => element.type === "button" && element.props.onClick === onClose)).toHaveLength(0);
  });

  it("starts the form again on the new version after a save, so a second save in the same panel is not refused", () => {
    const formOf = (version: string) => findAll(FieldEditDrawer({ ...base, field: { ...question, version } as EditableField }), (element) => element.type === FieldEditForm)[0] as unknown as { key: string; props: { field: EditableField } };
    expect(formOf("v2").key).not.toBe(formOf("v1").key);
    expect(formOf("v2").props.field.version).toBe("v2");
  });
});
