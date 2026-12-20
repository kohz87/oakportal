import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { TogglePill, TextInput } from "@/components/ui";
import { DraftSettingsCard } from "./DraftSettingsCard";
import { SettingsSaveRow } from "./SettingsSaveRow";

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("DraftSettingsCard", () => {
  const card = (saveAndContinue = true, autoDeleteDays = 14) => {
    slots.next = 0;
    return DraftSettingsCard({ formId: "ZZ-FORM-1", saveAndContinue, autoDeleteDays });
  };
  const days = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === TextInput)[0]!;
  const toggle = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === TogglePill)[0]!;
  const saveRow = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === SettingsSaveRow)[0]!;
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  it("disables the days box while saving is off", () => {
    expect(days(card(false, 30)).props.disabled).toBe(true);
    slots.values.length = 0;
    expect(days(card(true, 30)).props.disabled).toBe(false);
  });

  it("refuses 0 and 366 with a message and does not save", () => {
    const props = [true, 14] as const;
    days(card(...props)).props.onChange({ target: { value: "0" } });
    expect(textOf(card(...props))).toContain("Enter a whole number of days from 1 to 365.");
    saveRow(card(...props)).props.onSave();
    days(card(...props)).props.onChange({ target: { value: "366" } });
    saveRow(card(...props)).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("saves the switch and the days together under drafts", () => {
    const props = [false, 14] as const;
    toggle(card(...props)).props.onChange(true);
    days(card(...props)).props.onChange({ target: { value: "21" } });
    saveRow(card(...props)).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ drafts: { enabled: true, autoDeleteDays: 21 } });
  });
});
