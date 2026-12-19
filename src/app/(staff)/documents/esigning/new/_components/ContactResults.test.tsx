import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { ContactResults, type ContactResultsProps } from "./ContactResults";

const copyTo: WizardCopyRecipient[] = [{ id: "c1", name: "ZZ UX TEST Pm", email: "pm@example.com" }];

describe("ContactResults", () => {
  const contact = (name: string, email: string): SignerSource => ({ key: "k-" + name, name, role: "", email, address: "", contactId: null, officerId: null });
  const search = (status: ContactResultsProps["search"]["status"], contacts: SignerSource[] = [], problem = ""): ContactResultsProps["search"] => ({
    status,
    contacts,
    problem,
  });
  const props = (overrides: Partial<ContactResultsProps>): ContactResultsProps => ({ search: search("idle"), copyTo, picked: [], locked: false, onPick: vi.fn(), ...overrides });

  it("shows the two-character hint while idle", () => {
    expect(renderToStaticMarkup(<ContactResults {...props({})} />)).toContain("Enter at least 2 characters to search.");
  });

  it("shows a status line while loading", () => {
    expect(renderToStaticMarkup(<ContactResults {...props({ search: search("loading") })} />)).toContain("Loading contacts…");
  });

  it("shows the problem as an alert when the search failed", () => {
    const html = renderToStaticMarkup(<ContactResults {...props({ search: search("failed", [], "ZZ UX TEST problem") })} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("ZZ UX TEST problem");
  });

  it("says so when a finished search has no match", () => {
    expect(renderToStaticMarkup(<ContactResults {...props({ search: search("done") })} />)).toContain("No contact matches.");
  });

  it("shows Added, with no Add label, for someone already in CC (any letter case) or staged", () => {
    const html = renderToStaticMarkup(
      <ContactResults
        {...props({
          search: search("done", [contact("ZZ UX TEST Pm", "PM@example.com"), contact("ZZ UX TEST Staged", "staged@example.com")]),
          picked: [{ name: "ZZ UX TEST Staged", email: "staged@example.com" }],
        })}
      />,
    );
    expect(html.match(/>Added</g)?.length).toBe(2);
    expect(html).not.toContain('aria-label="Add ZZ UX TEST Pm to CC"');
    expect(html).not.toContain('aria-label="Add ZZ UX TEST Staged to CC"');
  });

  it("says No email on record and disables Add when the contact has no email", () => {
    const tree = ContactResults(props({ search: search("done", [contact("ZZ UX TEST Blank", "")]) }));
    const html = renderToStaticMarkup(<ContactResults {...props({ search: search("done", [contact("ZZ UX TEST Blank", "")]) })} />);
    expect(html).toContain("No email on record");
    const add = findElements(tree, (el) => el.type === Button)[0];
    expect(add.props.disabled).toBe(true);
  });

  it("says not a valid email address and disables Add for a bad address", () => {
    const tree = ContactResults(props({ search: search("done", [contact("ZZ UX TEST Bad", "bad-address")]) }));
    const html = renderToStaticMarkup(<ContactResults {...props({ search: search("done", [contact("ZZ UX TEST Bad", "bad-address")]) })} />);
    expect(html).toContain("not a valid email address");
    expect(findElements(tree, (el) => el.type === Button)[0].props.disabled).toBe(true);
  });

  it("disables every Add while locked", () => {
    const tree = ContactResults(props({ search: search("done", [contact("ZZ UX TEST One", "one@example.com")]), locked: true }));
    expect(findElements(tree, (el) => el.type === Button)[0].props.disabled).toBe(true);
  });

  it("calls onPick with the name and email when a normal Add is pressed", () => {
    const onPick = vi.fn();
    const tree = ContactResults(props({ search: search("done", [contact("ZZ UX TEST Two", "two@example.com")]), onPick }));
    const add = findElements(tree, (el) => el.props["aria-label"] === "Add ZZ UX TEST Two to CC");
    expect(add).toHaveLength(1);
    (add[0].props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledWith({ name: "ZZ UX TEST Two", email: "two@example.com" });
  });
});
