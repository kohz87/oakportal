import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CopyToCard } from "./CopyToCard";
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
    <SignerList signers={[signer]} order={order} onGroup={() => undefined} onMove={() => undefined} onEdit={() => undefined} onRemove={() => undefined} onPending={() => undefined} />,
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

  it("levels the CC Add button with its box, at the normal size, with no empty list above", () => {
    const html = renderToStaticMarkup(<CopyToCard copyTo={[]} alwaysCc={[]} onChange={() => undefined} onPending={() => undefined} />);
    expect(html).toContain('<form class="esg-inline esg-add-line"');
    expect(html).toContain('<button class="btn" type="submit">Add</button>');
    expect(html).not.toContain('class="list"');
    expect(styles).toContain(".esg-add-line > .btn { height: auto; }");
  });

  it("keeps Add signer beside the email box at every width, with a message under the box only", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => undefined} onPending={() => undefined} />);
    // Email and the button are one cell of the form's grid, so the button cannot drop to a row of its own when the grid fits three.
    expect(html).toMatch(/<div class="esg-email-line"><label class="field">.*name="email".*<\/label><button class="btn esg-add-signer"[^>]*>.*Add signer<\/button><\/div>/);
    expect(styles).toContain(".grid.esg-signer-form { gap: 10px; align-items: start; }");
    // The field takes the line's label, box and message rows; the button takes the box's row, so a message cannot push it down.
    expect(styles).toContain(".esg-email-line > .field { grid-column: 1; grid-row: 1 / span 3; display: grid; grid-template-rows: subgrid; row-gap: 6px; }");
    expect(styles).toContain(".btn.esg-add-signer { grid-column: 2; grid-row: 2; height: 42px; }");
  });

  it("keeps a refusal red inside a person row, whose text rule is muted, and puts the email box on its own line", () => {
    expect(styles).toContain(".li.esg-wrap-row .a span.form-error { color: var(--red); }");
    expect(styles).toContain(".esg-signer-email { flex-basis: 100%;");
  });

  it("gives Someone else's messages a full line, and keeps the phone's button clear of Save to Contacts", () => {
    expect(styles).toContain(".esg-signer-form > .full { grid-column: 1 / -1; }");
    expect(styles).toContain(".esg-email-line > .esg-save-contact { grid-column: 1; grid-row: 4; margin-top: 6px; }");
    expect(styles).toContain(".btn.esg-add-signer { grid-column: 1; grid-row: 5; justify-self: start; margin-top: 4px; }");
  });

  it("keeps the same line when Save to Contacts is offered: the box sits between the email field and the button", () => {
    const html = renderToStaticMarkup(<ManualSignerForm onAdd={() => undefined} onPending={() => undefined} canSaveContact />);
    expect(html).toMatch(/<div class="esg-email-line"><label class="field">.*name="email".*<\/label><label class="row-center esg-save-contact">.*Save to Contacts.*<\/label><button class="btn esg-add-signer"/);
  });

  it("greys the words of a Save to Contacts box that cannot be ticked yet", () => {
    expect(styles).toContain(".esg-save-contact:has(input:disabled) { color: var(--muted); }");
  });

  it("stacks the signing order one choice to a line on a phone", () => {
    const html = renderToStaticMarkup(<SignerOrderControl value="Parallel" onChange={() => undefined} />);
    expect(html).toContain('<div class="acts esg-order">');
    expect(styles).toContain("@media (max-width: 600px) { .esg-order .seg { flex-direction: column; align-items: stretch; } }");
  });

  it("puts CC beside Signers from the top, not sticking down the page", () => {
    const ctl = {
      state: initialWizardState(null, null),
      pickers: { alwaysCc: [] },
      update: () => undefined,
      addSigners: () => undefined,
      setPending: () => undefined,
      setFields: () => undefined,
    } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepSigners ctl={ctl} />);
    // The same width class as step 1's side column, so the column edge does not move between steps; only the sticking is off.
    expect(html).toContain('<aside class="side-col wiz-side esg-col-still">');
    expect(styles).toContain(".wiz-side.esg-col-still { position: static; }");
  });
});
