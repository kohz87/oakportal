import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignField, SigningAnswers } from "../_lib/signing-model";
import { FieldButton } from "./FieldButton";

describe("FieldButton", () => {
  const base: SignField = {
    id: "f1",
    documentId: "d1",
    documentName: "Share transfer.pdf",
    type: "SIGNATURE",
    page: 1,
    x: 0.1,
    y: 0.2,
    width: 0.3,
    height: 0.05,
    name: "Signature",
    required: true,
    value: "",
  };
  const none: SigningAnswers = { fields: {}, signature: "", initials: "" };
  const picture = "data:image/png;base64,AAAA";
  const render = (field: Partial<SignField>, answers: SigningAnswers = none, over: { current?: boolean; invalid?: boolean; size?: { width: number; height: number } | null } = {}) =>
    renderToStaticMarkup(
      <FieldButton
        field={{ ...base, ...field }}
        answers={answers}
        current={over.current ?? false}
        invalid={over.invalid ?? false}
        size={over.size === undefined ? null : over.size}
        onActivate={vi.fn()}
      />,
    );

  it("is a real button, with its id, its name and its state", () => {
    const html = render({});
    expect(html).toMatch(/^<button type="button"/);
    expect(html).toContain('id="box-f1"');
    expect(html).toContain('data-type="SIGNATURE"');
    expect(html).toContain('data-state="todo"');
    expect(html).toContain("Sign here: Signature, required, page 1 of Share transfer.pdf");
    expect(html).toContain("Sign here");
  });

  it("is still to do for an unfilled signature even when the flag says optional", () => {
    expect(render({ required: false })).toContain('data-state="todo"');
  });

  it("is optional for an optional text box", () => {
    expect(render({ type: "TEXT", required: false, name: "Company" })).toContain('data-state="optional"');
  });

  it("shows the picture once a signature is there", () => {
    const html = render({}, { ...none, signature: picture, fields: { f1: "on" } });
    expect(html).toContain('data-state="filled"');
    expect(html).toContain('<img src="' + picture + '" alt=""');
  });

  it("marks a ticked checkbox as pressed", () => {
    const html = render({ type: "CHECKBOX", name: "Agree" }, { ...none, fields: { f1: "on" } });
    expect(html).toContain('aria-pressed="true"');
  });

  it("shows a date as done and read-only", () => {
    const html = render({ type: "DATE_SIGNED", name: "Date", value: "12 Dec 2026" });
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("12 Dec 2026");
    expect(html).toContain('data-state="filled"');
  });

  it("shows a typed value with no size yet as plain text", () => {
    const html = render({ type: "TEXT", name: "Company" }, { ...none, fields: { f1: "Kopi Lane Pte" } });
    expect(html).toContain("Kopi Lane Pte");
  });

  it("marks an invalid box and links it to its message", () => {
    const html = render({}, none, { invalid: true });
    expect(html).toContain('data-invalid="true"');
    expect(html).toContain('aria-describedby="error-f1"');
  });

  it("places the box with percentages from the fractions", () => {
    const html = render({});
    expect(html).toContain("--x:10%");
    expect(html).toContain("--y:20%");
    expect(html).toContain("--w:30%");
    expect(html).toContain("--h:5%");
  });

  it("is the current step when it is the current field", () => {
    expect(render({}, none, { current: true })).toContain('aria-current="step"');
  });

  it("says optional in words, and required or optional on hover", () => {
    const html = render({ type: "TEXT", name: "Note", required: false });
    expect(html).toContain("Fill in (optional)");
    expect(html).toContain('title="Note (optional)"');
    expect(render({})).toContain('title="Signature (required)"');
  });

  it("says on hover that a signed box is changed by clicking it", () => {
    const html = render({}, { ...none, signature: picture, fields: { f1: "on" } });
    expect(html).toContain('title="Signature (click to change)"');
    expect(html).toContain("filled, can be changed");
  });

  it("shows the mark the signed PDF prints for a ticked box", () => {
    const html = render({ type: "CHECKBOX", name: "Confirm" }, { ...none, fields: { f1: "on" } });
    expect(html).toContain('<span aria-hidden="true">X</span>');
  });
});
