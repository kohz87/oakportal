import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ManualSignerForm } from "./ManualSignerForm";
import { SignerList } from "./SignerList";
import { SignerOrderControl } from "./SignerOrderControl";
import { StepSigners } from "./StepSigners";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardSigner } from "../_lib/wizard-types";
import type { WizardControls } from "./wizard-controls";

// The plain-CSS and markup rules that keep step 2 level, readable and in two columns.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./ContactSearchCard", () => ({ ContactSearchCard: () => null }));

const styles = readFileSync("src/styles/esigning.css", "utf8");
const signer = { id: "s1", name: "Mei Ling Tan", role: "Signer", email: "", group: "A" } as unknown as WizardSigner;
const list = (order: "Parallel" | "Sequential") =>
  renderToStaticMarkup(
    <SignerList signers={[signer]} order={order} onGroup={() => undefined} onMove={() => undefined} onEdit={() => undefined} onRemove={() => undefined} onPending={() => undefined} edit={() => ({ companyId: null, myEmail: "", person: null, loading: false, listFailed: false, canSaveContact: false, canUpdateContact: false, canLinkOfficer: false, canReadContacts: false, signerContactIds: [], onSaved: () => undefined })} />,
  );

describe("signers step layout", () => {
  it("shows the signer's badge as the app's avatar outside the muted text block, so initials and name stay dark", () => {
    const html = list("Parallel");
    expect(html).toMatch(/<div class="li sgr esg-wrap-row" id="signer-[^"]+"><span class="avatar esg-signer-avatar" style="--c:var\(--signer-0\)">ML<\/span><span class="a"><b>Mei Ling Tan · Signer<\/b>/);
    expect(list("Sequential")).toContain(">1</span><span class=\"a\">");
    expect(styles).toContain(".avatar.esg-signer-avatar { margin-left: 4px; box-shadow: 0 0 0 2px var(--card), 0 0 0 4px var(--c); }");
  });

  it("draws no line under the last signer, whose row sits inside a wrapper", () => {
    expect(styles).toContain(".list > .esg-contents:last-child > .li { border-bottom: 0; }");
  });

  it("gives Someone else's button, toggle and messages a full line each, at any width", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => undefined} onPending={() => undefined} canSaveContact />);
    // The toggle is its own row after the email field, before the button.
    expect(html).toMatch(/name="email".*<\/label><label class="tpill full"><input type="checkbox" role="switch"[^>]*.*Save to Contacts.*<button class="btn full esg-add-signer"/);
    expect(styles).toContain(".grid.esg-signer-form { gap: 10px; align-items: start; }");
    expect(styles).toContain(".esg-signer-form > .full { grid-column: 1 / -1; }");
    expect(styles).toContain(".esg-signer-form > .btn.esg-add-signer { justify-self: start; }");
  });

  it("keeps a refusal red and a missing email amber inside a person row, whose text rule is muted", () => {
    expect(styles).toContain(".li.esg-wrap-row .a span.form-error { color: var(--red); }");
    expect(styles).toContain(".li.esg-wrap-row .a span.esg-amber { color: var(--amber); }");
  });

  it("stacks the signing order one choice to a line on a phone", () => {
    const html = renderToStaticMarkup(<SignerOrderControl value="Parallel" onChange={() => undefined} />);
    expect(html).toContain('<div class="acts esg-order">');
    expect(styles).toContain("@media (max-width: 600px) { .esg-order .seg { flex-direction: column; align-items: stretch; } }");
  });

  it("puts the side column (Pinned) beside the main column (Signers), and Signers carries the chosen tint", () => {
    const ctl = {
      state: initialWizardState(null, null),
      pickers: { canPinSigners: true },
      update: () => undefined,
      addSigners: () => undefined,
      setPending: () => undefined,
      setFields: () => undefined,
    } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepSigners ctl={ctl} />);
    expect(html).not.toContain("Copy when completed");
    expect(html).toContain('<section id="wizard-signers" class="card card-chosen">');
    // The same width class as step 1's narrow column, so the column edge does not move between steps; only the sticking is off.
    expect(html).toMatch(/<div class="grow esg-col"><section id="wizard-signers".*<div class="side-col wiz-side esg-col-still"><section/);
    expect(styles).toContain(".wiz-side.esg-col-still { position: static; }");
  });

  it("stacks Someone else straight under Pinned, and never pairs a side card with a main card in a row", () => {
    const ctl = {
      state: initialWizardState("c1", "ZZ UX TEST Company"),
      pickers: { canPinSigners: true },
      update: () => undefined,
      addSigners: () => undefined,
      setPending: () => undefined,
      setFields: () => undefined,
    } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepSigners ctl={ctl} />);
    expect(html.split('class="row"').length - 1).toBe(1);
    const side = html.slice(html.indexOf('<div class="side-col wiz-side esg-col-still">'));
    expect(side.indexOf("Pinned signers")).toBeGreaterThan(-1);
    expect(side.indexOf("Pinned signers")).toBeLessThan(side.indexOf("wiz-narrow-form"));
    // Nothing sits between the two side cards: Someone else opens right where Pinned's card closes.
    expect(side).toMatch(/<\/section><div class="wiz-narrow-form">/);
    const main = html.slice(html.indexOf('<div class="grow esg-col">'), html.indexOf('<div class="side-col'));
    expect(main).toContain('id="wizard-signers"');
    expect(main).not.toContain("wiz-narrow-form");
  });

  it("stacks Someone else's fields one to a line in step 2's narrow column, with no row placing left to put a message above the button", () => {
    const ctl = {
      state: initialWizardState(null, null),
      pickers: { canPinSigners: false },
      update: () => undefined,
      addSigners: () => undefined,
      setPending: () => undefined,
      setFields: () => undefined,
    } as unknown as WizardControls;
    expect(renderToStaticMarkup(<StepSigners ctl={ctl} />)).toMatch(/<div class="wiz-narrow-form"><section.*class="grid esg-signer-form"/);
    const narrow = readFileSync("src/styles/esigning-wizard.css", "utf8");
    expect(narrow).toContain(".wiz-narrow-form .grid.esg-signer-form { grid-template-columns: minmax(0, 1fr); }");
    expect(narrow).not.toMatch(/\.wiz-narrow-form[^{]*(esg-email-line|\{[^}]*grid-row)/);
  });
});
