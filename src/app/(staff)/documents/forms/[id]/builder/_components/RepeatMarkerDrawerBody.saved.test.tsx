import { beforeEach, describe, expect, it, vi } from "vitest";
import { SectionLabel } from "@/components/ui";
import { FORM_SAVED_EVENT } from "@/components/ui/form-saved-event";
import { DIALOG_DIRTY_EVENT } from "@/components/ui/mark-dialog-dirty";
import type { EditableField } from "../_lib/editable-field";
import { saveFormFieldAction } from "../actions/save-form-field-action";
import { saveRepeatSectionAction } from "../actions/save-repeat-section-action";
import { RepeatMarkerDrawerBody } from "./RepeatMarkerDrawerBody";
import { RepeatSectionForm } from "./RepeatSectionForm";
import { RepeatSectionRuleForm } from "./RepeatSectionRuleForm";

// The body is called as a plain function (hooks stubbed) around a stand-in wrapper element. Made-up names only.
const page = vi.hoisted(() => ({
  toast: vi.fn(),
  dispatch: vi.fn(),
  listeners: new Map<string, (event: unknown) => void>(),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useContext: () => ({ toast: page.toast }),
  useRef: (value: unknown = null) => ({
    current: value ?? { dispatchEvent: page.dispatch, addEventListener: (type: string, listener: (event: unknown) => void) => page.listeners.set(type, listener), removeEventListener: () => {} },
  }),
  useEffect: (effect: () => void) => void effect(),
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/save-repeat-section-action", () => ({ saveRepeatSectionAction: vi.fn() }));
vi.mock("../actions/save-form-field-action", () => ({ saveFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

describe("RepeatMarkerDrawerBody after a save", () => {
  const field = { id: "rs", key: "rs", type: "PAGE_BREAK", label: "ZZ UX TEST entries", condition: null, repeat: { settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null }, members: [] } } as unknown as EditableField;
  type Element = { type: unknown; props: { children?: unknown; onInput?: () => void; action: (previous: null, data: FormData) => Promise<unknown> } };
  const open = () => {
    const tree = RepeatMarkerDrawerBody({ formId: "form-1", field, earlierFields: [] }) as unknown as { props: { children: Element[] } };
    const [settingsBox, heading, ruleBox] = tree.props.children;
    return { heading: heading!, settingsBox: settingsBox!, ruleBox: ruleBox!, settings: settingsBox!.props.children as Element, rule: ruleBox!.props.children as Element };
  };
  const save = (form: Element) => form.props.action(null, new FormData());
  const savedEvents = () => page.dispatch.mock.calls.filter(([event]) => (event as Event).type === FORM_SAVED_EVENT && (event as Event).bubbles).length;

  beforeEach(() => {
    page.toast.mockClear();
    page.dispatch.mockClear();
    vi.mocked(saveRepeatSectionAction).mockResolvedValue({ ok: true } as never);
    vi.mocked(saveFormFieldAction).mockResolvedValue({ ok: true } as never);
  });

  it("puts a heading over the show or hide rule, so the two Save buttons are not read as one form", () => {
    const { heading } = open();
    expect(heading.type).toBe(SectionLabel);
    expect(heading.props.children).toBe("Show or hide this section");
  });

  it("says a finished save worked, to the person and to the drawer", async () => {
    const forms = open();
    expect(forms.settings.type).toBe(RepeatSectionForm);
    expect(forms.rule.type).toBe(RepeatSectionRuleForm);
    forms.settingsBox.props.onInput!();
    await save(forms.settings);
    expect(page.toast).toHaveBeenCalledWith("Repeating section saved");
    expect(savedEvents()).toBe(1);
  });

  it("stays quiet after a failed save, so the drawer still asks", async () => {
    vi.mocked(saveRepeatSectionAction).mockResolvedValue({ ok: false } as never);
    const forms = open();
    forms.settingsBox.props.onInput!();
    await save(forms.settings);
    expect(page.toast).not.toHaveBeenCalled();
    expect(savedEvents()).toBe(0);
  });

  it("keeps asking while the other form holds unsaved typing", async () => {
    const forms = open();
    forms.settingsBox.props.onInput!();
    forms.ruleBox.props.onInput!();
    await save(forms.settings);
    expect(savedEvents()).toBe(0);
    await save(forms.rule);
    expect(page.toast).toHaveBeenLastCalledWith("Rule saved");
    expect(savedEvents()).toBe(1);
  });

  it("keeps asking after a rule is changed with a button and only the settings are saved", async () => {
    const forms = open();
    page.listeners.get(DIALOG_DIRTY_EVENT)!({});
    await save(forms.settings);
    expect(savedEvents()).toBe(0);
    await save(forms.rule);
    expect(savedEvents()).toBe(1);
  });

  it("stops a form's own saved message before it reaches the drawer", () => {
    open();
    const stopPropagation = vi.fn();
    page.listeners.get(FORM_SAVED_EVENT)!({ target: {}, stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();
  });
});
