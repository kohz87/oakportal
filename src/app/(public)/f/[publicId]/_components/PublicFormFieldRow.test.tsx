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
    // The message line is there for the page to fill in, empty and hidden.
    expect(out).toMatch(/<p id="pf-legal_name-error" class="foot-note pub-missing" data-pub-message="" hidden=""><\/p>/);
    expect(out).not.toContain("aria-describedby");
  });
  it("draws the box of a stored ID number without required, and with required when nothing is stored", () => {
    expect(render({ isIdNumber: true }, { hasStoredId: true })).not.toMatch(/<input[^>]*required/);
    expect(render({ isIdNumber: true })).toMatch(/<input[^>]*required/);
  });
  it("keeps the label, hint and ID note in a head, and the control and message in a body, so a row of questions lines up", () => {
    const out = render({ hint: { kind: "text", text: "A hint." } });
    expect(out).toMatch(/<div class="pub-head"><div class="pub-label-line">.*A hint\..*<\/div><div class="pub-body"><input/s);
  });
  it("names what the page needs to check Continue: the key, type, whether it is needed and what is kept", () => {
    const out = render({}, { hasStoredId: true });
    expect(out).toContain('data-pub-row="legal_name"');
    expect(out).toContain('data-pub-type="SHORT_TEXT"');
    expect(out).toContain('data-pub-need="1"');
    expect(render({ isRequired: false })).not.toContain("data-pub-need");
    expect(render({ isRequired: false, requiredMark: true })).toContain('data-pub-need="1"');
    expect(render({ isReadOnly: true })).not.toContain("data-pub-need");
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

  it("says when a dropdown is fed by a section's entries, so the page does not ask for it before there are entries", () => {
    expect(render({ type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "name" } } as unknown as Partial<PublicFormField>)).toContain('data-pub-feeds="1"');
    expect(render({ type: "DROPDOWN" })).not.toContain("data-pub-feeds");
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
