import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("./use-settings-save", () => ({ useSettingsSave: () => ({ save: mocks.save, pending: false, error: null }) }));

import { TogglePill } from "@/components/ui";
import { LookSettingsCard } from "./LookSettingsCard";

beforeEach(() => {
  slots.values.length = 0;
  vi.clearAllMocks();
});

describe("LookSettingsCard", () => {
  const card = (props: { hideLogo: boolean; hideFooter: boolean }) => {
    slots.next = 0;
    return LookSettingsCard({ formId: "ZZ-FORM-1", ...props });
  };
  const toggle = (tree: ReturnType<typeof card>, label: string) => findElements(tree, (element) => element.type === TogglePill && element.props.label === label)[0]!;

  it("shows the logo switch off when the logo is hidden", () => {
    const tree = card({ hideLogo: true, hideFooter: false });
    expect(toggle(tree, "Show logo").props.checked).toBe(false);
    expect(toggle(tree, "Show footer").props.checked).toBe(true);
  });

  it("saves the logo switch as hideLogo, the reverse of what it shows", () => {
    toggle(card({ hideLogo: true, hideFooter: false }), "Show logo").props.onChange(true);
    expect(mocks.save).toHaveBeenCalledWith({ hideLogo: false }, expect.any(Function));
  });

  it("saves the footer switch as hideFooter", () => {
    toggle(card({ hideLogo: false, hideFooter: false }), "Show footer").props.onChange(false);
    expect(mocks.save).toHaveBeenCalledWith({ hideFooter: true }, expect.any(Function));
  });

  it("puts a switch back when the save fails", () => {
    const props = { hideLogo: false, hideFooter: false };
    toggle(card(props), "Show logo").props.onChange(false);
    expect(toggle(card(props), "Show logo").props.checked).toBe(false);
    mocks.save.mock.calls[0][1]();
    expect(toggle(card(props), "Show logo").props.checked).toBe(true);
  });
});
