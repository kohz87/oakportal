import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { TextArea, TextInput } from "@/components/ui";
import { CompletionSettingsCard } from "./CompletionSettingsCard";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";

const completion: SettingsTabProps["completion"] = {
  reviewStep: true,
  reviewTitle: null,
  reviewIntro: null,
  submitLabel: "Send",
  successTitle: "Thanks",
  successMessage: null,
  showPdfActions: false,
};

// Calls the card as a function and returns the tree it draws, so a test can press its buttons and type into its boxes.

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("CompletionSettingsCard", () => {
  const card = (props = { formId: "ZZ-FORM-1", completion }) => {
    slots.next = 0;
    return CompletionSettingsCard(props);
  };
  const box = (tree: ReturnType<typeof card>, type: unknown, maxLength: number) =>
    findElements(tree, (element) => element.type === type && element.props.maxLength === maxLength)[0]!;
  const saveRow = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === SettingsSaveRow)[0]!;

  it("shows the stored title, message and submit wording", () => {
    const tree = card({ formId: "ZZ-FORM-1", completion: { ...completion, successMessage: "Thank you, {reference}." } });
    expect(box(tree, TextInput, 120).props.value).toBe("Thanks");
    expect(box(tree, TextArea, 1000).props.value).toBe("Thank you, {reference}.");
    expect(box(tree, TextInput, 60).props.value).toBe("Send");
  });

  it("saves only the boxes that changed", () => {
    box(card(), TextInput, 120).props.onChange({ target: { value: "We have your form" } });
    saveRow(card()).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ completion: { successTitle: "We have your form" } });
  });

  it("saves a cleared box as nothing", () => {
    box(card(), TextInput, 60).props.onChange({ target: { value: "   " } });
    saveRow(card()).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ completion: { submitLabel: null } });
  });

  it("never puts the other completion keys in the patch", () => {
    box(card(), TextInput, 120).props.onChange({ target: { value: "New" } });
    saveRow(card()).props.onSave();
    const patch = mocks.save.mock.calls[0]![0] as { completion: Record<string, unknown> };
    expect(Object.keys(patch.completion)).toEqual(["successTitle"]);
  });

  it("keeps the limits of the completion texts", () => {
    const tree = card();
    expect(box(tree, TextInput, 120)).toBeDefined();
    expect(box(tree, TextArea, 1000)).toBeDefined();
    expect(box(tree, TextInput, 60)).toBeDefined();
  });
});
