import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FieldKind, WizardField } from "../_lib/wizard-types";
import { FieldActionBar } from "./FieldActionBar";
import { SelectedFieldCard } from "./SelectedFieldCard";

describe("Must be ticked", () => {
  const nothing = () => {};
  const field = (kind: FieldKind): WizardField => ({ key: "f", documentId: "d", page: 1, signerId: "r", kind, rect: { x: 0, y: 0, width: 0.1, height: 0.1 }, required: true, label: "" });
  const card = (kind: FieldKind) =>
    renderToStaticMarkup(
      <SelectedFieldCard field={field(kind)} signers={[]} onSigner={nothing} onKind={nothing} onName={nothing} onNameCommit={nothing} onRequired={nothing} onDelete={nothing} onDuplicate={nothing} onDone={nothing} />,
    );
  const bar = (kind: FieldKind) =>
    renderToStaticMarkup(
      <FieldActionBar summary="Field" signerId="r" signers={[]} onSigner={nothing} onDelete={nothing} onDuplicate={nothing} onDone={nothing} kind={kind} required onRequired={nothing} />,
    );

  it("shows on the selected card and the phone bar for a checkbox only", () => {
    for (const render of [card, bar]) {
      expect(render("CHECKBOX")).toContain("Must be ticked");
      expect(render("TEXT")).not.toContain("Must be ticked");
    }
  });
  it("offers a name box with the signer's default as its hint", () => {
    expect(card("CHECKBOX")).toContain('placeholder="Confirmation"');
  });
});
