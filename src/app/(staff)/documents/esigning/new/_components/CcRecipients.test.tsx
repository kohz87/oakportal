import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import type { AlwaysCc } from "./use-always-cc";
import { CcRecipients, type CcRecipientsProps } from "./CcRecipients";
import { CcRow } from "./CcRow";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("./use-contact-search", () => ({ useContactSearch: () => ({ contacts: [], status: "idle", problem: "" }) }));

const copies: WizardCopyRecipient[] = [
  { id: "c1", name: "ZZ UX TEST Pm", email: "PM@example.com" },
  { id: "c2", name: "ZZ UX TEST Ops", email: "ops@example.com" },
];

describe("CcRecipients", () => {
  function alwaysCcOf(list: string[] = ["pm@example.com"]): AlwaysCc & { set: ReturnType<typeof vi.fn> } {
    return {
      list,
      busy: null,
      error: null,
      has: (email: string) => list.some((item) => item.toLowerCase() === email.toLowerCase()),
      set: vi.fn(async () => undefined),
    };
  }

  function propsOf(overrides: Partial<CcRecipientsProps> = {}): CcRecipientsProps & { alwaysCc: ReturnType<typeof alwaysCcOf> } {
    return {
      copyTo: copies,
      alwaysCc: alwaysCcOf(),
      canSetAlwaysCc: true,
      copiesOn: true,
      onChange: vi.fn(),
      ...overrides,
    } as CcRecipientsProps & { alwaysCc: ReturnType<typeof alwaysCcOf> };
  }

  // The rows of a fresh call, each with its own tree of buttons and boxes.
  function rowsOf(props: CcRecipientsProps) {
    hooks.next = 0;
    return findElements(CcRecipients(props), (element) => element.type === CcRow);
  }

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
  });

  it("lists each person with Remove, Add and whether they are always in CC", () => {
    const html = renderToStaticMarkup(<CcRecipients {...propsOf()} />);
    expect(html).toContain("ZZ UX TEST Pm");
    expect(html).toContain("ZZ UX TEST Ops");
    expect(html).toContain('aria-label="Remove PM@example.com from this envelope"');
    expect(html).toContain('aria-label="Add someone to CC"');
    // The list holds pm@example.com in lower case; the row for PM@example.com (other letter case) is ticked.
    expect(html).toMatch(/aria-label="Always CC PM@example\.com"[^>]*checked/);
    expect(html).not.toMatch(/aria-label="Always CC ops@example\.com"[^>]*checked/);
  });

  it("disables Always CC and says why without the permission", () => {
    const html = renderToStaticMarkup(<CcRecipients {...propsOf({ canSetAlwaysCc: false })} />);
    expect(html).toMatch(/aria-label="Always CC PM@example\.com"[^>]*disabled/);
    expect(html).toContain("Only people who can change workspace settings can set Always CC.");
  });

  it("warns when copies to CC are off", () => {
    const html = renderToStaticMarkup(<CcRecipients {...propsOf({ copiesOn: false })} />);
    expect(html).toContain("Copies to CC are switched off, so these people get nothing.");
  });

  it("removing takes the person off this envelope only", () => {
    const props = propsOf();
    const [first] = rowsOf(props);
    const remove = findElements(CcRow(first.props as never), (element) => element.props["aria-label"] === "Remove PM@example.com from this envelope")[0];
    remove.props.onClick();
    expect(props.onChange).toHaveBeenCalledWith([copies[1]]);
    expect(props.alwaysCc.set).not.toHaveBeenCalled();
  });

  it("unticking Always calls set(email, false) and keeps the row", () => {
    const props = propsOf();
    const [first] = rowsOf(props);
    const box = findElements(CcRow(first.props as never), (element) => element.props["aria-label"] === "Always CC PM@example.com")[0];
    box.props.onChange(false);
    expect(props.alwaysCc.set).toHaveBeenCalledWith("PM@example.com", false);
    expect(props.onChange).not.toHaveBeenCalled();
  });

  it("says to switch Always CC off, not to untick it", () => {
    expect(renderToStaticMarkup(<CcRecipients {...propsOf()} />)).toContain("on every new envelope until you switch it off.");
  });
});
