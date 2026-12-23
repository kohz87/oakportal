import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { Button, ConfirmDialog, DateTimeInput, TogglePill } from "@/components/ui";
import { ClosingSettingsCard } from "./ClosingSettingsCard";
import { SettingsSaveRow } from "./SettingsSaveRow";

// 14:00 in Singapore on 25 Dec 2026.
const closesAt = new Date("2026-12-25T06:00:00.000Z");

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
  vi.useFakeTimers();
  // 10:00 in Singapore on 23 Dec 2026.
  vi.setSystemTime(new Date("2026-12-23T02:00:00.000Z"));
});
afterEach(() => void vi.useRealTimers());

describe("ClosingSettingsCard", () => {
  const card = (props: { acceptingResponses: boolean; closesAt: Date | null }) => {
    slots.next = 0;
    return ClosingSettingsCard({ formId: "ZZ-FORM-1", ...props });
  };
  const find = (tree: ReturnType<typeof card>, type: unknown) => findElements(tree, (element) => element.type === type)[0]!;
  const clearButton = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === Button && element.props.children === "Clear")[0]!;
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };
  // The date box tells the card what it would post.
  const setBoxValue = (value: string, props = { acceptingResponses: true, closesAt: closesAt as Date | null }) => find(card(props), DateTimeInput).props.onWireChange(value);

  it("shows the stored close time as Singapore local text", () => {
    expect(find(card({ acceptingResponses: true, closesAt }), DateTimeInput).props.defaultValue).toBe("2026-12-25T14:00");
  });

  it("clearing the time saves nothing for the close time", () => {
    const props = { acceptingResponses: true, closesAt };
    clearButton(card(props)).props.onClick();
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ closesAt: null }, undefined, expect.any(Function));
  });

  it("remounts the date box empty when Clear is pressed, so the old time is not left on screen or read on save", () => {
    const props = { acceptingResponses: true, closesAt };
    const before = find(card(props), DateTimeInput);
    clearButton(card(props)).props.onClick();
    const after = find(card(props), DateTimeInput);
    expect(after.key).not.toBe(before.key);
    expect(after.props.defaultValue).toBe("");
  });

  it("says a time in the past closes the form straight away", () => {
    expect(textOf(card({ acceptingResponses: true, closesAt: new Date("2020-01-01T00:00:00.000Z") }))).toContain("closes straight away");
    expect(textOf(card({ acceptingResponses: true, closesAt }))).not.toContain("closes straight away");
  });

  it("saves a new time as a moment with the Singapore offset", () => {
    const props = { acceptingResponses: true, closesAt };
    setBoxValue("2027-01-10T09:30");
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ closesAt: "2027-01-10T09:30:00+08:00" }, undefined, expect.any(Function));
  });

  it("refuses a time it cannot read and does not save", () => {
    const props = { acceptingResponses: true, closesAt };
    setBoxValue("tomorrow at lunch");
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(textOf(card(props))).toContain("Enter a date and time");
  });

  it("refuses a time that has the shape of one but is none", () => {
    const props = { acceptingResponses: true, closesAt };
    setBoxValue("2026-12-25T25:99");
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(textOf(card(props))).toContain("Enter a date and time");
  });

  it("has no Today button, which with a blank time would close the form at once", () => {
    expect(find(card({ acceptingResponses: true, closesAt: null }), DateTimeInput).props.todayShortcut).toBe(false);
  });

  it("says before saving that the time in the box has passed, and asks before it saves", () => {
    const props = { acceptingResponses: true, closesAt: null };
    expect(textOf(card(props))).not.toContain("closes as soon as you save");
    // "today" with no time.
    setBoxValue("2026-12-23T00:00", props);
    expect(textOf(card(props))).toContain("23 Dec 2026, 00:00 has passed, so the form closes as soon as you save.");
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(find(card(props), ConfirmDialog).props.open).toBe(true);
    find(card(props), ConfirmDialog).props.onCancel();
    expect(find(card(props), ConfirmDialog).props.open).toBe(false);
    expect(mocks.save).not.toHaveBeenCalled();
    find(card(props), SettingsSaveRow).props.onSave();
    find(card(props), ConfirmDialog).props.onConfirm();
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith({ closesAt: "2026-12-23T00:00:00+08:00" }, undefined, expect.any(Function));
    expect(find(card(props), ConfirmDialog).props.open).toBe(false);
  });

  it("asks when the time came while the card was open, and not for a time still to come", () => {
    const props = { acceptingResponses: true, closesAt: null };
    setBoxValue("2026-12-23T10:05", props);
    const row = find(card(props), SettingsSaveRow).props;
    vi.setSystemTime(new Date("2026-12-23T02:05:00.000Z"));
    row.onSave();
    expect(find(card(props), ConfirmDialog).props.open).toBe(true);
    expect(mocks.save).not.toHaveBeenCalled();
    find(card(props), ConfirmDialog).props.onCancel();
    setBoxValue("2026-12-23T10:06", props);
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).toHaveBeenCalledOnce();
  });

  it("saves the accepting switch on its own", () => {
    const props = { acceptingResponses: true, closesAt };
    find(card(props), TogglePill).props.onChange(false);
    find(card(props), SettingsSaveRow).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ acceptingResponses: false }, undefined, expect.any(Function));
  });

  it("is no longer changed once the save went through, so Save is not left pressing nothing", () => {
    const props = { acceptingResponses: true, closesAt };
    clearButton(card(props)).props.onClick();
    expect(find(card(props), SettingsSaveRow).props.dirty).toBe(true);
    find(card(props), SettingsSaveRow).props.onSave();
    expect(find(card(props), SettingsSaveRow).props.dirty).toBe(true);
    mocks.save.mock.calls[0][2]();
    expect(find(card(props), SettingsSaveRow).props.dirty).toBe(false);
  });
});
