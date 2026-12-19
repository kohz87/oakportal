import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, Dialog, DiscardChangesDialog, TogglePill } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { AddCcBody, type AddCcBodyProps } from "./AddCcBody";
import { AddCcDialog } from "./AddCcDialog";
import { ContactResults } from "./ContactResults";
import { StagedCcList } from "./StagedCcList";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
const search = vi.hoisted(() => ({ contacts: [] as unknown[], status: "idle" as string, problem: "" }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/components/ui", async (original) => ({
  ...(await original<typeof import("@/components/ui")>()),
  // The dialog shell is not under test: it shows its children.
  Dialog: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("./use-contact-search", () => ({ useContactSearch: () => search }));

const copyTo: WizardCopyRecipient[] = [{ id: "c1", name: "ZZ UX TEST Pm", email: "pm@example.com" }];

describe("AddCcDialog", () => {
  const contact = (name: string, email: string): SignerSource => ({
    key: "k-" + name,
    name,
    role: "",
    email,
    address: "",
    contactId: null,
    officerId: null,
  });

  function props(overrides: Partial<AddCcBodyProps> = {}): AddCcBodyProps {
    return { copyTo, canSetAlwaysCc: true, saving: false, onDone: vi.fn(async () => undefined), onClose: vi.fn(), ...overrides };
  }

  // Calls the body afresh, as a re-render would, so its tree shows what it holds now.
  function body(p: AddCcBodyProps) {
    hooks.next = 0;
    return AddCcBody(p);
  }

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    search.contacts = [];
    search.status = "idle";
    search.problem = "";
  });

  // The tree of a child component the body renders (the test does not expand components by itself).
  const inner = (p: AddCcBodyProps, component: (props: never) => unknown) => {
    const element = findElements(body(p), (candidate) => candidate.type === component)[0];
    return (component as (props: unknown) => never)(element.props);
  };
  const typeBox = (p: AddCcBodyProps, value: string) =>
    findElements(body(p), (element) => element.props.id === "cc-email")[0].props.onChange({ target: { value } });
  const submit = (p: AddCcBodyProps) => findElements(body(p), (element) => element.type === "form")[0].props.onSubmit({ preventDefault: () => undefined });
  const buttonNamed = (p: AddCcBodyProps, text: string) => findElements(body(p), (element) => element.type === Button && element.props.children === text)[0];
  const pressDone = async (p: AddCcBodyProps) => buttonNamed(p, "Done").props.onClick();
  const stage = (p: AddCcBodyProps, value: string) => {
    typeBox(p, value);
    submit(p);
  };
  const problemOf = (p: AddCcBodyProps) => {
    const line = findElements(body(p), (element) => element.props.id === "cc-email-problem")[0];
    return line ? (line.props.children as string) : null;
  };

  it("has the title, the sub-line, both labels, the hint, the or divider, the toggle and Cancel and Done", () => {
    const html = renderToStaticMarkup(<AddCcDialog open copyTo={[]} canSetAlwaysCc saving={false} onDone={vi.fn()} onClose={vi.fn()} />);
    for (const text of ["Add to CC", "Recipients receive signed documents, not a signing link.", "Search existing contacts", "Enter at least 2 characters to search.", "Add by email address", 'role="separator"', 'placeholder="name@example.com"', "Always CC these recipients", "Automatically include them in every new envelope.", "Cancel", "Done"]) expect(html).toContain(text);
  });

  it("disables the Always CC toggle and says why without the permission", () => {
    const html = renderToStaticMarkup(<AddCcBody {...props({ canSetAlwaysCc: false })} />);
    expect(html).toContain("Only people who can change workspace settings can set this.");
    expect(html).not.toContain("Automatically include them in every new envelope.");
    const tick = findElements(body(props({ canSetAlwaysCc: false })), (element) => element.type === TogglePill)[0];
    expect(tick.props.disabled).toBe(true);
  });

  it("levels the CC Add button with its box, at the normal size, with no empty list above", () => {
    const html = renderToStaticMarkup(<AddCcBody {...props({ copyTo: [] })} />);
    expect(html).toContain('<form class="esg-inline esg-add-line"');
    expect(html).toContain('<button class="btn" type="submit">Add</button>');
    expect(html).not.toContain('class="list"');
    expect(readFileSync("src/styles/esigning.css", "utf8")).toContain(".esg-add-line > .btn { height: auto; }");
  });

  it("refuses a blank, malformed or repeated address with its message under the field", () => {
    const p = props();
    stage(p, "");
    expect(problemOf(p)).toBe("Enter an email address, for example name@example.com.");
    stage(p, "not-an-email");
    expect(problemOf(p)).toBe("That does not look like an email address. Use the form name@example.com.");
    stage(p, "PM@example.com");
    expect(problemOf(p)).toBe("That address is already in the CC list.");
    expect(p.onDone).not.toHaveBeenCalled();
  });

  it("keeps a typed address listed until Done, and calls onDone only then, with the toggle", async () => {
    const p = props();
    findElements(body(p), (element) => element.type === TogglePill)[0].props.onChange(true);
    stage(p, "zz.new@example.com");
    expect(p.onDone).not.toHaveBeenCalled();
    const html = renderToStaticMarkup(body(p));
    expect(html).toContain("To add (1)");
    expect(html).toContain("zz.new@example.com");
    await pressDone(p);
    expect(p.onDone).toHaveBeenCalledWith([{ name: "zz.new", email: "zz.new@example.com" }], true);
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("a person picked twice is listed once, and the same address typed after is refused", () => {
    search.status = "done";
    search.contacts = [contact("ZZ UX TEST Ann", "ann@example.com")];
    const p = props();
    const add = () => findElements(inner(p, ContactResults), (element) => element.props["aria-label"] === "Add ZZ UX TEST Ann to CC")[0];
    add().props.onClick();
    expect(renderToStaticMarkup(body(p))).toContain("To add (1)");
    stage(p, "ANN@example.com");
    expect(problemOf(p)).toBe("That address is already in the CC list.");
  });

  it("removing a staged person takes them off the list", async () => {
    const p = props();
    stage(p, "zz.one@example.com");
    findElements(inner(p, StagedCcList), (element) => element.props["aria-label"] === "Remove zz.one@example.com from the list")[0].props.onClick();
    expect(renderToStaticMarkup(body(p))).not.toContain("To add");
    await pressDone(p);
    expect(p.onDone).not.toHaveBeenCalled();
  });

  it("Done adds an address that was typed and not added", async () => {
    const p = props();
    typeBox(p, "zz.typed@example.com");
    await pressDone(p);
    expect(p.onDone).toHaveBeenCalledWith([{ name: "zz.typed", email: "zz.typed@example.com" }], false);
  });

  it("Done stays open on a typed address that is refused", async () => {
    const p = props();
    typeBox(p, "not-an-email");
    await pressDone(p);
    expect(p.onDone).not.toHaveBeenCalled();
    expect(p.onClose).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(body(p))).toContain("That does not look like an email address.");
  });

  it("Done with nobody picked just closes", async () => {
    const p = props();
    await pressDone(p);
    expect(p.onDone).not.toHaveBeenCalled();
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  // What Escape, the X, a click outside and Cancel call.
  const close = (p: AddCcBodyProps) => findElements(body(p), (element) => element.type === Dialog)[0].props.onClose();
  const question = (p: AddCcBodyProps) => findElements(body(p), (element) => element.type === DiscardChangesDialog)[0].props;

  it("Cancel and closing with nothing picked just close", () => {
    const p = props();
    close(p);
    buttonNamed(p, "Cancel").props.onClick();
    expect(p.onClose).toHaveBeenCalledTimes(2);
    expect(p.onDone).not.toHaveBeenCalled();
  });

  it("Cancel with people picked asks, and discarding adds nobody", () => {
    const p = props();
    stage(p, "zz.one@example.com");
    buttonNamed(p, "Cancel").props.onClick();
    expect(p.onClose).not.toHaveBeenCalled();
    expect(question(p).open).toBe(true);
    question(p).onKeep();
    expect(question(p).open).toBe(false);
    close(p);
    question(p).onDiscard();
    expect(p.onClose).toHaveBeenCalledTimes(1);
    expect(p.onDone).not.toHaveBeenCalled();
  });

  it("adds no address the save would refuse, typed or from Contacts", () => {
    search.status = "done";
    search.contacts = [contact("ZZ UX TEST Dots", "zz..dots@example.com")];
    const p = props();
    const html = renderToStaticMarkup(body(p));
    expect(html).toContain("zz..dots@example.com · not a valid email address");
    expect(html).toMatch(/aria-label="Add ZZ UX TEST Dots to CC"[^>]*disabled/);
    stage(p, "zz..dots@example.com");
    expect(problemOf(p)).toBe("That does not look like an email address. Use the form name@example.com.");
  });

  it("shows no Always CC refusal line in the dialog, even with the toggle on and someone picked", () => {
    const p = { ...props(), error: "Use at most 10 addresses." } as AddCcBodyProps;
    findElements(body(p), (element) => element.type === TogglePill)[0].props.onChange(true);
    stage(p, "zz.one@example.com");
    const html = renderToStaticMarkup(body(p));
    expect(html).toContain("To add (1)");
    expect(html).not.toContain("Not set to Always CC");
    expect(html).not.toContain("Use at most 10 addresses.");
  });

  it("while Done saves: shows Saving…, disables Done and ignores closing", async () => {
    let finish: () => void = () => undefined;
    const p = props({ onDone: vi.fn(() => new Promise<void>((resolve) => (finish = resolve))) });
    stage(p, "zz.one@example.com");
    const pending = pressDone(p);
    expect(buttonNamed(p, "Saving…").props.disabled).toBe(true);
    close(p);
    expect(p.onClose).not.toHaveBeenCalled();
    expect(question(p).open).toBe(false);
    finish();
    await pending;
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("an Always CC save running elsewhere does not hold the Add buttons", () => {
    search.status = "done";
    search.contacts = [contact("ZZ UX TEST Ann", "ann@example.com")];
    const p = props({ saving: true });
    const tree = body(p);
    const emailAdd = findElements(tree, (element) => element.type === Button && element.props.type === "submit")[0];
    expect(emailAdd.props.disabled).toBe(false);
    expect(findElements(tree, (element) => element.type === ContactResults)[0].props.locked).toBe(false);
    expect(buttonNamed(p, "Done").props.disabled).toBe(true);
  });
});
