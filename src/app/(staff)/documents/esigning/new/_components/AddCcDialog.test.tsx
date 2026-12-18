import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, DiscardChangesDialog, TogglePill } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { AddCcBody, type AddCcBodyProps } from "./AddCcBody";
import { AddCcDialog } from "./AddCcDialog";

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
    return { copyTo, canSetAlwaysCc: true, saving: false, error: null, onAdd: vi.fn(), onClose: vi.fn(), ...overrides };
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

  it("offers a search and an email box, with Always CC only when allowed", () => {
    const html = renderToStaticMarkup(<AddCcDialog open copyTo={[]} canSetAlwaysCc saving={false} error={null} onAdd={vi.fn()} onClose={vi.fn()} />);
    expect(html).toContain("Search contacts by name or email");
    expect(html).toContain('aria-label="CC email address"');
    expect(html).toContain("Always CC the people I add here");
    const limited = renderToStaticMarkup(<AddCcDialog open copyTo={[]} canSetAlwaysCc={false} saving={false} error={null} onAdd={vi.fn()} onClose={vi.fn()} />);
    expect(limited).not.toContain("Always CC the people I add here");
  });

  it("levels the CC Add button with its box, at the normal size, with no empty list above", () => {
    const html = renderToStaticMarkup(<AddCcBody {...props({ copyTo: [] })} />);
    expect(html).toContain('<form class="esg-inline esg-add-line"');
    expect(html).toContain('<button class="btn" type="submit">Add</button>');
    expect(html).not.toContain('class="list"');
    expect(readFileSync("src/styles/esigning.css", "utf8")).toContain(".esg-add-line > .btn { height: auto; }");
  });

  it("shows Added for someone already in CC and no Add without an email", () => {
    search.status = "done";
    search.contacts = [contact("ZZ UX TEST Pm", "PM@example.com"), contact("ZZ UX TEST Nomail", "")];
    const html = renderToStaticMarkup(<AddCcBody {...props()} />);
    expect(html).toContain("Added");
    expect(html).not.toContain('aria-label="Add ZZ UX TEST Pm to CC"');
    expect(html).toContain("No email on record");
    expect(html).toMatch(/aria-label="Add ZZ UX TEST Nomail to CC"[^>]*disabled/);
  });

  // Types a value into the email box and presses Add, then returns the problem line (or null).
  function typeAndAdd(p: AddCcBodyProps, value: string): string | null {
    const field = findElements(body(p), (element) => element.props["aria-label"] === "CC email address")[0];
    field.props.onChange({ target: { value } });
    const form = findElements(body(p), (element) => element.type === "form")[0];
    form.props.onSubmit({ preventDefault: () => undefined });
    const line = findElements(body(p), (element) => element.props.id === "cc-email-problem")[0];
    return line ? (line.props.children as string) : null;
  }

  it("refuses a blank, malformed or repeated address with its message", () => {
    const p = props();
    expect(typeAndAdd(p, "")).toBe("Enter an email address, for example name@example.com.");
    expect(typeAndAdd(p, "not-an-email")).toBe("That does not look like an email address. Use the form name@example.com.");
    expect(typeAndAdd(p, "PM@example.com")).toBe("That address is already in the CC list.");
    expect(p.onAdd).not.toHaveBeenCalled();
  });

  it("adds a typed address with the name taken from it, and passes the Always tick", () => {
    const p = props();
    const tick = findElements(body(p), (element) => element.type === TogglePill)[0];
    tick.props.onChange(true);
    expect(typeAndAdd(p, "zz.new@example.com")).toBeNull();
    expect(p.onAdd).toHaveBeenCalledWith({ name: "zz.new", email: "zz.new@example.com" }, true);
  });

  const tickAlways = (p: AddCcBodyProps) =>
    findElements(body(p), (element) => element.type === TogglePill)[0].props.onChange(true);
  const type = (p: AddCcBodyProps, value: string) =>
    findElements(body(p), (element) => element.props["aria-label"] === "CC email address")[0].props.onChange({ target: { value } });
  const done = (p: AddCcBodyProps) => findElements(body(p), (element) => element.props.variant === "primary")[0].props.onClick();

  it("says who was added and, inside the dialog, why they were not set to Always CC", () => {
    const p = props();
    // A refusal left from before this opening is not about anyone added here.
    const earlier = props({ error: "Use at most 10 addresses." });
    expect(renderToStaticMarkup(body(earlier))).not.toContain("Use at most 10 addresses.");
    tickAlways(p);
    typeAndAdd(p, "zz.new@example.com");
    const html = renderToStaticMarkup(body({ ...p, error: "Use at most 10 addresses." }));
    expect(html).toContain('<p class="foot-note" role="status">Added zz.new@example.com</p>');
    expect(html).toContain('<p class="form-error" role="alert">Not set to Always CC: Use at most 10 addresses.</p>');
  });

  it("Done adds an address that was typed and not added, then closes", () => {
    const p = props();
    type(p, "zz.typed@example.com");
    done(p);
    expect(p.onAdd).toHaveBeenCalledWith({ name: "zz.typed", email: "zz.typed@example.com" }, false);
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("Done stays open on a typed address that is refused", () => {
    const p = props();
    type(p, "not-an-email");
    done(p);
    expect(p.onAdd).not.toHaveBeenCalled();
    expect(p.onClose).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(body(p))).toContain("That does not look like an email address.");
  });

  // What Escape, the X and a click outside call.
  const close = (p: AddCcBodyProps) => findElements(body(p), (element) => element.type === Dialog)[0].props.onClose();
  const question = (p: AddCcBodyProps) => findElements(body(p), (element) => element.type === DiscardChangesDialog)[0].props;

  it("closing adds a good address that was typed and not added", () => {
    const p = props();
    type(p, "zz.typed@example.com");
    close(p);
    expect(p.onAdd).toHaveBeenCalledWith({ name: "zz.typed", email: "zz.typed@example.com" }, false);
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("closing with an empty box just closes", () => {
    const p = props();
    close(p);
    expect(p.onAdd).not.toHaveBeenCalled();
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("closing with something that is not an address asks before dropping it", () => {
    const p = props();
    type(p, "not-an-email");
    close(p);
    expect(p.onClose).not.toHaveBeenCalled();
    expect(question(p).open).toBe(true);
    question(p).onKeep();
    expect(question(p).open).toBe(false);
    close(p);
    question(p).onDiscard();
    expect(p.onClose).toHaveBeenCalledTimes(1);
    expect(p.onAdd).not.toHaveBeenCalled();
  });

  it("adds no address the save would refuse, typed or from Contacts", () => {
    search.status = "done";
    search.contacts = [contact("ZZ UX TEST Dots", "zz..dots@example.com")];
    const p = props();
    const html = renderToStaticMarkup(body(p));
    expect(html).toContain("zz..dots@example.com · not a valid email address");
    expect(html).toMatch(/aria-label="Add ZZ UX TEST Dots to CC"[^>]*disabled/);
    expect(typeAndAdd(p, "zz..dots@example.com")).toBe("That does not look like an email address. Use the form name@example.com.");
    expect(p.onAdd).not.toHaveBeenCalled();
  });
});
