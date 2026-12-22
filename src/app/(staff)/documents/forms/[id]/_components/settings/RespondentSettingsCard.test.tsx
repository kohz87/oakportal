import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { SettingsSaveRow } from "./SettingsSaveRow";
import { RespondentSettingsCard } from "./RespondentSettingsCard";

const questions = [
  { key: "name", label: "Full name" },
  { key: "email", label: "Email" },
  { key: "passport", label: "Passport" },
];

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("RespondentSettingsCard", () => {
  const card = (chosen: string[]) => {
    slots.next = 0;
    return RespondentSettingsCard({ formId: "ZZ-FORM-1", questions, chosen });
  };
  const boxes = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === "input" && element.props.type === "checkbox");
  const saveRow = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === SettingsSaveRow)[0]!;
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  it("says what the choice does, and that received responses are renamed", () => {
    const tree = card([]);
    expect(findElements(tree, (element) => element.props.title === "Respondent name")).toHaveLength(1);
    const text = textOf(tree);
    expect(text).toContain("Choose up to 5 questions that name each response. Responses already received are renamed too. Names they had before are replaced and do not come back.");
    expect(text).toContain("A name taken from a question you untick is removed.");
  });

  it("lists the questions in form order and ticks the stored ones", () => {
    const tree = card(["passport", "name"]);
    expect(boxes(tree).map((box) => box.props.checked)).toEqual([true, false, true]);
    expect(textOf(tree).indexOf("Full name")).toBeLessThan(textOf(tree).indexOf("Passport"));
  });

  it("has nothing to save until a tick changes", () => {
    expect(saveRow(card(["name"])).props.dirty).toBe(false);
    boxes(card(["name"]))[1]!.props.onChange({ target: { checked: true } });
    expect(saveRow(card(["name"])).props.dirty).toBe(true);
  });

  it("saves the ticked keys in form order, whatever the order of ticking", () => {
    boxes(card(["passport"]))[0]!.props.onChange({ target: { checked: true } });
    saveRow(card(["passport"])).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ respondent: { nameFieldKeys: ["name", "passport"] } });
  });

  it("saves an empty list when every tick is removed", () => {
    boxes(card(["email"]))[1]!.props.onChange({ target: { checked: false } });
    saveRow(card(["email"])).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ respondent: { nameFieldKeys: [] } });
  });

  it("treats a stored key that is no longer a question as nothing to change", () => {
    const tree = card(["gone", "name"]);
    expect(saveRow(tree).props.dirty).toBe(false);
  });

  it("sits in the Forms spacing", () => {
    const tree = card([]);
    expect(tree.props.className).toBe("frm-space");
  });

  it("can be saved again when a renaming stopped part way", () => {
    slots.next = 0;
    const tree = RespondentSettingsCard({ formId: "ZZ-FORM-1", questions, chosen: ["name"], unfinished: true });
    expect(saveRow(tree).props.dirty).toBe(true);
    expect(textOf(tree)).toContain("Not every response was renamed. Save again to finish.");
    saveRow(tree).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ respondent: { nameFieldKeys: ["name"] } });
  });

  it("stops a sixth tick", () => {
    const six = Array.from({ length: 6 }, (_, index) => ({ key: "q" + index, label: "Question " + index }));
    slots.next = 0;
    const tree = RespondentSettingsCard({ formId: "ZZ-FORM-1", questions: six, chosen: six.slice(0, 5).map((question) => question.key) });
    expect(boxes(tree).map((box) => box.props.disabled)).toEqual([false, false, false, false, false, true]);
  });

  it("shows an ID number question as one that cannot be chosen, says why, and never saves it", () => {
    const mixed = [
      { key: "full", label: "Full name (as per NRIC/Passport)", blocked: true },
      { key: "name", label: "Preferred name" },
    ];
    const show = () => {
      slots.next = 0;
      return RespondentSettingsCard({ formId: "ZZ-FORM-1", questions: mixed, chosen: ["full"] });
    };
    expect(boxes(show()).map((box) => [box.props.checked, box.props.disabled])).toEqual([[false, true], [false, false]]);
    const text = textOf(show());
    expect(text).toContain("Full name (as per NRIC/Passport)");
    expect(text).toContain("Cannot be chosen: it counts as an ID number question");
    expect(text).toContain("add a separate name question");
    expect(saveRow(show()).props.dirty).toBe(false);
    boxes(show())[1]!.props.onChange({ target: { checked: true } });
    saveRow(show()).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ respondent: { nameFieldKeys: ["name"] } });
  });

  it("says there is nothing to choose when every listed question is an ID number", () => {
    slots.next = 0;
    const tree = RespondentSettingsCard({ formId: "ZZ-FORM-1", questions: [{ key: "n", label: "NRIC number", blocked: true }], chosen: [] });
    expect(textOf(tree)).toContain("This form has no questions that can name a person yet.");
  });

  it("discards to the stored choice after the page is refreshed with it", () => {
    boxes(card(["name"]))[1]!.props.onChange({ target: { checked: true } });
    saveRow(card(["name", "email"])).props.onReset();
    expect(boxes(card(["name", "email"])).map((box) => box.props.checked)).toEqual([true, true, false]);
  });

  it("keeps a long name beside its box and lines the note up with the names", () => {
    slots.next = 0;
    const tree = RespondentSettingsCard({ formId: "ZZ-FORM-1", questions: [{ key: "n", label: "ZZ UX TEST name" }, { key: "id", label: "NRIC", blocked: true }], chosen: [] });
    expect(findElements(tree, (element) => element.type === "label").map((label) => label.props.className)).toEqual(["row-center check-row", "row-center check-row"]);
    expect(findElements(tree, (element) => element.type === "p" && textOf(element).startsWith("Cannot be chosen"))[0]!.props.className).toBe("foot-note check-note");
  });
});
