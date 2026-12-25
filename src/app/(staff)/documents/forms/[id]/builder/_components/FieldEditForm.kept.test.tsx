import { afterEach, describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { FieldEditForm, type FieldEditFormProps } from "./FieldEditForm";

// A form whose action is a function is cleared by React when the action returns, also when the save was refused. So the
// question form must send itself by hand. It is called as a plain function (hooks stubbed). Made-up names only.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [typeof value === "function" ? (value as () => unknown)() : value, () => {}],
  useRef: (value: unknown = null) => ({ current: value }),
  useEffect: () => {},
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../_lib/use-field-setup", () => ({ useFieldSetup: (original: unknown) => ({ value: original, update: () => {}, patchJson: "" }) }));
vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

describe("saving a question", () => {
  const field = { id: "q1", key: "zz_q", label: "ZZ UX TEST question", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, linkedPresetId: null, conditionRaw: null, setup: null, rules: null } as unknown as EditableField;
  const formAction = vi.fn();
  const props = { formId: "f1", field, earlierFields: [], allFields: [field], hasAnswers: false, hasSetup: false, presets: [], tab: "general", onTab: () => {}, hasOptions: false, formAction, state: { ok: false, error: "Refused" }, pending: false } as unknown as FieldEditFormProps;

  it("never hands React a function as the form's action, so a refused save keeps what was typed", () => {
    const form = FieldEditForm(props) as { props: Record<string, unknown> };
    expect(typeof form.props.action).not.toBe("function");
    expect(form.props.method).toBe("post");
  });

  it("sends the form's data itself, with the button that was pressed", () => {
    formAction.mockClear();
    vi.stubGlobal("FormData", class { constructor(public readonly form: unknown, public readonly submitter: unknown) {} });
    const form = FieldEditForm(props) as { props: { onSubmit: (event: unknown) => void } };
    const element = { querySelector: () => null };
    const submitter = { name: "save" };
    const preventDefault = vi.fn();
    form.props.onSubmit({ currentTarget: element, nativeEvent: { submitter }, preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(formAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ form: element, submitter }));
  });

  it("does not send again while a save is running", () => {
    formAction.mockClear();
    const form = FieldEditForm({ ...props, pending: true }) as { props: { onSubmit: (event: unknown) => void } };
    const preventDefault = vi.fn();
    form.props.onSubmit({ currentTarget: { querySelector: () => null }, nativeEvent: { submitter: null }, preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(formAction).not.toHaveBeenCalled();
  });

  it("posts the version it was opened with, and shows what the save says about earlier answers", () => {
    const parts = (extra: object) => {
      const form = FieldEditForm({ ...props, field: { ...field, version: "v1" }, ...extra } as FieldEditFormProps) as { props: { children: unknown[] } };
      return form.props.children.filter((child): child is { type: string; props: Record<string, unknown> } => typeof child === "object" && child !== null && "props" in child);
    };
    expect(parts({}).find((child) => child.props.name === "seenVersion")?.props.value).toBe("v1");
    const note = "2 answers were given under the old wording. They keep it.";
    expect(parts({ state: { ok: true, note } }).find((child) => child.props.role === "status")?.props.children).toBe(note);
    expect(parts({ state: { ok: true } }).some((child) => child.props.role === "status")).toBe(false);
  });
});
