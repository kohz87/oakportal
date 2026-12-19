import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import type { AlwaysCc } from "./use-always-cc";
import { CcRecipients, type CcRecipientsProps } from "./CcRecipients";
import { AddCcDialog } from "./AddCcDialog";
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
  function alwaysCcOf(list: string[] = ["pm@example.com"]): AlwaysCc & { set: ReturnType<typeof vi.fn>; setMany: ReturnType<typeof vi.fn> } {
    return {
      list,
      busy: null,
      error: null,
      has: (email: string) => list.some((item) => item.toLowerCase() === email.toLowerCase()),
      set: vi.fn(async () => undefined),
      setMany: vi.fn(async () => undefined),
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
    expect(html).toContain("Add CC recipient");
    expect(html).toContain('aria-label="About Always CC"');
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

  it("explains Always CC in its tip, saying to switch it off", () => {
    expect(renderToStaticMarkup(<CcRecipients {...propsOf()} />)).toContain("Switch it off to stop.");
  });

  const dialogOf = (props: CcRecipientsProps) => {
    hooks.next = 0;
    return findElements(CcRecipients(props), (element) => element.type === AddCcDialog)[0].props as { onDone: (people: { name: string; email: string }[], always: boolean) => Promise<void> };
  };
  const two = [
    { name: "ZZ UX TEST A", email: "a@example.com" },
    { name: "ZZ UX TEST B", email: "b@example.com" },
  ];

  it("Done adds everyone picked in one change and saves them to Always CC in one batch", async () => {
    const props = propsOf();
    await dialogOf(props).onDone(two, true);
    expect(props.onChange).toHaveBeenCalledTimes(1);
    const next = vi.mocked(props.onChange).mock.calls[0][0];
    expect(next.slice(0, 2)).toEqual(copies);
    expect(next.slice(2).map((copy) => copy.email)).toEqual(["a@example.com", "b@example.com"]);
    expect(props.alwaysCc.setMany).toHaveBeenCalledWith(["a@example.com", "b@example.com"], true);
  });

  it("Done without the toggle, or without permission, never touches the workspace list", async () => {
    const off = propsOf();
    await dialogOf(off).onDone(two, false);
    expect(off.onChange).toHaveBeenCalledTimes(1);
    expect(off.alwaysCc.setMany).not.toHaveBeenCalled();
    const limited = propsOf({ canSetAlwaysCc: false });
    await dialogOf(limited).onDone(two, true);
    expect(limited.alwaysCc.setMany).not.toHaveBeenCalled();
  });

  it("anchors the Always CC tooltip to the panel row, so it fits the panel at every width", () => {
    const css = readFileSync("src/styles/esigning.css", "utf8");
    expect(css).toMatch(/\.esg-cc-sub \{[^}]*position: relative/);
    expect(css).toContain(".esg-cc-sub .info-tip { position: static; }");
    expect(css).toContain(".esg-cc-sub .info-tip-pop { inset-inline: 0; width: auto; max-width: none; }");
    expect(renderToStaticMarkup(<CcRecipients {...propsOf()} />)).toMatch(/class="esg-cc-sub"><label[\s\S]*class="info-tip"/);
  });
});
