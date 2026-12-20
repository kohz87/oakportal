import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { TextArea, TogglePill } from "@/components/ui";
import { NotificationSettingsCard } from "./NotificationSettingsCard";
import { SettingsSaveRow } from "./SettingsSaveRow";

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("NotificationSettingsCard", () => {
  const card = (props: { staffEmailOn: boolean; recipients: string[] }) => {
    slots.next = 0;
    return NotificationSettingsCard({ formId: "ZZ-FORM-1", attachmentMode: "attachments", ...props });
  };
  const toggle = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === TogglePill)[0]!;
  const addresses = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === TextArea)[0]!;
  const saveRow = (tree: ReturnType<typeof card>) => findElements(tree, (element) => element.type === SettingsSaveRow)[0]!;
  // The words on the card, in order, without the controls' own markup.
  const textOf = (node: unknown): string => {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join(" ");
    if (node && typeof node === "object" && "props" in node) return textOf((node as { props: { children?: unknown } }).props.children);
    return "";
  };

  it("shows the switch off and says so for an imported form with addresses and no switch", () => {
    const tree = card({ staffEmailOn: false, recipients: ["ZZ-staff@example.test"] });
    expect(toggle(tree).props.checked).toBe(false);
    expect(textOf(tree)).toContain("Emails are off until you switch them on.");
  });

  it("does not turn the switch on without an address and does not save", () => {
    const tree = card({ staffEmailOn: false, recipients: [] });
    toggle(tree).props.onChange(true);
    expect(mocks.save).not.toHaveBeenCalled();
    expect(textOf(card({ staffEmailOn: false, recipients: [] }))).toContain("Add at least one email address first.");
  });

  it("trims, lower-cases and removes repeats from the addresses in the patch", () => {
    const props = { staffEmailOn: false, recipients: [] };
    addresses(card(props)).props.onChange({ target: { value: "  Staff@Example.test \n staff@example.test\n\nother@example.test " } });
    saveRow(card(props)).props.onSave();
    expect(mocks.save).toHaveBeenCalledWith({ notifications: { completionRecipientEmails: ["staff@example.test", "other@example.test"] } });
  });

  it("shows a message under the addresses for one that is not an address, and does not save", () => {
    const props = { staffEmailOn: true, recipients: ["staff@example.test"] };
    addresses(card(props)).props.onChange({ target: { value: "staff@example.test\nnot-an-address" } });
    expect(textOf(card(props))).toContain("Check this address: not-an-address");
    saveRow(card(props)).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("saves only the staff email switch when it is changed", () => {
    toggle(card({ staffEmailOn: false, recipients: ["staff@example.test"] })).props.onChange(true);
    expect(mocks.save).toHaveBeenCalledWith({ notifications: { staffEmailEnabled: true } }, expect.any(Function));
  });

  it("puts the switch back to off when the save fails", () => {
    const props = { staffEmailOn: false, recipients: ["staff@example.test"] };
    toggle(card(props)).props.onChange(true);
    expect(toggle(card(props)).props.checked).toBe(true);
    mocks.save.mock.calls[0][1]();
    expect(toggle(card(props)).props.checked).toBe(false);
  });

  it("refuses to empty the address list while staff emails are on", () => {
    const props = { staffEmailOn: true, recipients: ["staff@example.test"] };
    addresses(card(props)).props.onChange({ target: { value: "" } });
    saveRow(card(props)).props.onSave();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(textOf(card(props))).toContain("Keep at least one email address");
  });
});
