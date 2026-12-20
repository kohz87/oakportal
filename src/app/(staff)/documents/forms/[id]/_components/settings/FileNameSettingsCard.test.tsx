import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn(), setFieldValidationAction: vi.fn(), toast: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: mocks.toast }) }));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));
vi.mock("../../actions/set-field-validation-action", () => ({ setFieldValidationAction: mocks.setFieldValidationAction }));

import { TextInput } from "@/components/ui";
import { FileNameSettingsCard } from "./FileNameSettingsCard";
import { SettingsSaveRow } from "./SettingsSaveRow";

const uploads = [{ id: "f3", key: "passport", label: "Passport", template: "[field_key] passport" }];

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
  mocks.setFieldValidationAction.mockResolvedValue({ ok: true, formId: "ZZ-FORM-1" });
});

describe("FileNameSettingsCard", () => {
  const card = (props: { pdfTemplate: string | null; uploadQuestions: typeof uploads }) => {
    slots.next = 0;
    return FileNameSettingsCard({ formId: "ZZ-FORM-1", questionKeys: ["name", "passport"], ...props });
  };
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };
  const boxes = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === TextInput);
  const button = (tree: ReturnType<typeof card>, label: string) => findElements(tree, (element) => element.props.children === label)[0]!;

  it("lists the placeholders with what they mean", () => {
    const text = textOf(card({ pdfTemplate: null, uploadQuestions: [] }));
    expect(text).toContain("[form_title]");
    expect(text).toContain("The name of the form");
    expect(text).toContain("[name]");
  });

  it("flags a placeholder it does not know but still shows the box", () => {
    const tree = card({ pdfTemplate: "[form_title] [nope]", uploadQuestions: [] });
    expect(textOf(tree)).toContain("Not a name we know: [nope]");
    expect(boxes(tree)[0]!.props.value).toBe("[form_title] [nope]");
  });

  it("saves an upload template through the question's rule action with only that key", async () => {
    card({ pdfTemplate: null, uploadQuestions: uploads });
    boxes(card({ pdfTemplate: null, uploadQuestions: uploads }))[1]!.props.onChange({ target: { value: "[name] passport" } });
    await button(card({ pdfTemplate: null, uploadQuestions: uploads }), "Save file name").props.onClick();
    expect(mocks.setFieldValidationAction).toHaveBeenCalledWith({
      formId: "ZZ-FORM-1",
      fieldId: "f3",
      patch: { uploadFileNameTemplate: "[name] passport" },
    });
  });

  it("does not show the upload part when there are no upload questions", () => {
    const tree = card({ pdfTemplate: null, uploadQuestions: [] });
    expect(textOf(tree)).not.toContain("Uploaded files");
    expect(findElements(tree, (element) => element.props.children === "Save file name")).toHaveLength(0);
  });

  it("saves the PDF name under fileNaming", () => {
    const tree = card({ pdfTemplate: null, uploadQuestions: [] });
    boxes(tree)[0]!.props.onChange({ target: { value: " [form_title] " } });
    findElements(card({ pdfTemplate: null, uploadQuestions: [] }), (element) => element.type === SettingsSaveRow)[0]!.props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ fileNaming: { pdfTemplate: "[form_title]" } });
  });

  it("puts a placeholder into the PDF name when it is pressed", () => {
    card({ pdfTemplate: "[form_title]", uploadQuestions: [] });
    button(card({ pdfTemplate: "[form_title]", uploadQuestions: [] }), "[submission_id]").props.onClick();
    expect(boxes(card({ pdfTemplate: "[form_title]", uploadQuestions: [] }))[0]!.props.value).toBe("[form_title] [submission_id]");
  });
});
