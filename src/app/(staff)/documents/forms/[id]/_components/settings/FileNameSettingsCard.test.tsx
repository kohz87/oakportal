import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn(), setFieldValidationAction: vi.fn(), toast: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("@/components/ui", async (original) => ({ ...(await original<object>()), useToast: () => ({ toast: mocks.toast }) }));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));
vi.mock("../../actions/set-field-validation-action", () => ({ setFieldValidationAction: mocks.setFieldValidationAction }));

import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "@/server/forms/file-name-variables";
import { FileNameBox } from "../../../_components/FileNameBox";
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
    return FileNameSettingsCard({ formId: "ZZ-FORM-1", questionKeys: ["name", "passport"], fileNameQuestions: [{ key: "name", label: "Full name" }], ...props });
  };
  const boxes = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === FileNameBox);
  const button = (tree: ReturnType<typeof card>, label: string) => findElements(tree, (element) => element.props.children === label)[0]!;

  it("shows no list of codes: each box has the parts to insert, by plain words", () => {
    const tree = card({ pdfTemplate: null, uploadQuestions: uploads });
    expect(findElements(tree, (element) => element.type === "li" || element.props.className === "chip")).toHaveLength(0);
    const [pdf, upload] = boxes(tree);
    expect(pdf!.props.variables).toEqual(FILE_NAME_VARIABLES);
    expect(upload!.props.variables).toEqual([...FILE_NAME_VARIABLES, ...UPLOAD_FILE_NAME_VARIABLES]);
    expect(pdf!.props.questions).toEqual([{ key: "name", label: "Full name" }]);
    expect(upload!.props.questions).toEqual([{ key: "name", label: "Full name" }]);
  });

  it("still knows every question key, so a saved name does not start warning", () => {
    const [pdf, upload] = boxes(card({ pdfTemplate: null, uploadQuestions: uploads }));
    expect(pdf!.props.known).toEqual([...FILE_NAME_VARIABLES.map((variable) => variable.name), "name", "passport"]);
    expect(upload!.props.known).toEqual(expect.arrayContaining(["field_key", "name", "passport"]));
  });

  it("saves an upload template through the question's rule action with only that key", async () => {
    card({ pdfTemplate: null, uploadQuestions: uploads });
    boxes(card({ pdfTemplate: null, uploadQuestions: uploads }))[1]!.props.onChange("[name] passport");
    await button(card({ pdfTemplate: null, uploadQuestions: uploads }), "Save file name").props.onClick();
    expect(mocks.setFieldValidationAction).toHaveBeenCalledWith({
      formId: "ZZ-FORM-1",
      fieldId: "f3",
      patch: { uploadFileNameTemplate: "[name] passport" },
    });
  });

  it("does not show the upload part when there are no upload questions", () => {
    const tree = card({ pdfTemplate: null, uploadQuestions: [] });
    expect(findElements(tree, (element) => element.props.children === "Uploaded files")).toHaveLength(0);
    expect(findElements(tree, (element) => element.props.children === "Save file name")).toHaveLength(0);
  });

  it("saves the PDF name under fileNaming", () => {
    const tree = card({ pdfTemplate: null, uploadQuestions: [] });
    boxes(tree)[0]!.props.onChange(" [form_title] ");
    findElements(card({ pdfTemplate: null, uploadQuestions: [] }), (element) => element.type === SettingsSaveRow)[0]!.props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ fileNaming: { pdfTemplate: "[form_title]" } });
  });
});
