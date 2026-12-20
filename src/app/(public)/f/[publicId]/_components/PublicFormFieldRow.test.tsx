import { publicOption } from "../../../../../../tests/helpers/public-option";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormFieldRow } from "./PublicFormFieldRow";

const field: PublicFormField = {
  id: "f1", key: "legal_name", type: "SHORT_TEXT", label: "Legal name", helpText: null, placeholder: null, isRequired: true,
  hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [],
};

const render = (patch: Partial<PublicFormField>, extra: { error?: string | null; hasStoredId?: boolean; focusFirst?: boolean } = {}) =>
  renderToStaticMarkup(
    <PublicFormFieldRow field={{ ...field, ...patch }} value="" uploadUrl="/f/x/upload" error={extra.error ?? null} hasStoredId={extra.hasStoredId} focusFirst={extra.focusFirst ?? false} />,
  );

describe("PublicFormFieldRow errors", () => {
  it("marks the control and shows the message under it", () => {
    const out = render({}, { error: "This question is required." });
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('aria-describedby="pf-legal_name-error"');
    expect(out).toContain('id="pf-legal_name-error"');
    expect(out).toContain("This question is required.");
  });
  it("leaves a good question unmarked", () => {
    const out = render({});
    expect(out).not.toContain("aria-invalid");
    expect(out).not.toContain("-error");
  });
});

describe("PublicFormFieldRow hint and tip", () => {
  it("shows the hint under the label with an id the control points at", () => {
    const out = render({ hint: { kind: "text", text: "As on your registration." } });
    expect(out).toContain('id="pf-legal_name-hint"');
    expect(out).toContain("As on your registration.");
    expect(out.indexOf("Legal name")).toBeLessThan(out.indexOf("As on your registration."));
    expect(out).toContain('aria-describedby="pf-legal_name-hint"');
  });

  it("never prints the help text when its tooltip is off (Oakcloud showed nothing)", () => {
    const out = render({ helpText: "Secret staff wording" });
    expect(out).not.toContain("Secret staff wording");
    expect(out).not.toContain("aria-describedby");
  });

  it("shows the help text as a tip when the tooltip is on, and lists it in describedby after the hint", () => {
    const out = render({ hint: { kind: "text", text: "Hint" }, tooltip: { content: { kind: "text", text: "Tip words" }, mode: "hover", tint: "grey" } });
    expect(out).toContain("Tip words");
    expect(out).toContain('id="pf-legal_name-help"');
    expect(out).toContain('aria-describedby="pf-legal_name-hint pf-legal_name-help"');
  });

  it("opens a click-mode tip with a plain details element (no script) tinted by a token class only", () => {
    const out = render({ tooltip: { content: { kind: "html", html: "<b>More</b>" }, mode: "click", tint: "blue" } });
    expect(out).toContain("<details");
    expect(out).toContain("pub-tint-blue");
    expect(out).not.toContain("style=");
    expect(out).not.toContain("#");
  });

  it("lists hint, help, ID note and error together, in reading order", () => {
    const out = render(
      { isIdNumber: true, hint: { kind: "text", text: "Hint" }, tooltip: { content: { kind: "text", text: "Tip" }, mode: "hover", tint: "grey" } },
      { error: "Bad", hasStoredId: true },
    );
    expect(out).toContain('aria-describedby="pf-legal_name-hint pf-legal_name-help pf-legal_name-note pf-legal_name-error"');
    expect(out).toContain('id="pf-legal_name-note"');
  });

  it("does not run hostile hint markup (the server sanitised it; the component adds nothing)", () => {
    const out = render({ hint: { kind: "html", html: "<p>Safe</p>" } });
    expect(out).toContain("<p>Safe</p>");
  });
});

describe("PublicFormFieldRow accessible name", () => {
  it("names a control whose label is hidden, from the label text", () => {
    const out = render({ hideLabel: true });
    expect(out).toContain('aria-label="Legal name"');
    expect(out).not.toContain("<label");
  });

  it("falls back to the question key in words when there is no label at all", () => {
    expect(render({ label: null, key: "date_of_birth" })).toContain('aria-label="date of birth"');
  });

  it("adds no aria-label when the label is shown", () => {
    expect(render({})).not.toContain("aria-label");
  });

  it("names a hidden-label choice group", () => {
    const out = render({ type: "SINGLE_CHOICE", hideLabel: true, options: [publicOption("a", "A")] });
    expect(out).toContain('role="radiogroup"');
    expect(out).toContain('aria-label="Legal name"');
  });
});

describe("PublicFormFieldRow text limits", () => {
  it("gives the browser the same limit as the server: 500 short, 20000 long", () => {
    expect(render({})).toContain('maxLength="500"');
    expect(render({ type: "LONG_TEXT" })).toContain('maxLength="20000"');
  });
});
