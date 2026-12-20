import { publicOption } from "../../../../../../tests/helpers/public-option";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormPageForm } from "../_lib/form-page-state";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import { fileInputName } from "@/server/forms/public/file-input-name";
import type { PagingState } from "../_lib/build-form-page-view";
import { PublicFormView } from "./PublicFormView";
import { PublicFormRules } from "./PublicFormRules";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { readRuleAnswers } from "@/server/forms/public/read-rule-answers";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

const field = (key: string, type: string, label: string) => ({
  id: key,
  key,
  type,
  label,
  helpText: null,
  placeholder: null,
  isRequired: false,
  hideLabel: false,
  isReadOnly: false,
  isIdNumber: false,
  condition: null,
  options: [],
  conditionUnsupported: true,
});

const form: PublicFormPageForm = {
  publicId: "pub-made-up-1",
  title: "Kopi Lane intake",
  description: null,
  canSave: false,
  fields: [field("company", "SHORT_TEXT", "Company"), field("notes", "PARAGRAPH", "Notes")],
  answers: {},
  storedFiles: [],
  draftToken: null,
  linkToken: null,
  submitToken: "preview",
  notice: null,
  fieldErrors: {},
  resumeUrl: null,
  resumeExpiresText: null,
  storedIdKeys: [],
};

describe("PublicFormView condition warning", () => {
  it("shows the staff note on each affected question in the staff preview only", () => {
    const html = renderToStaticMarkup(<PublicFormView form={form} preview />);
    expect(html.split("Staff note:").length - 1).toBe(2);
  });

  it("shows a rule in plain words in the staff preview only", () => {
    const ruled = { ...form, fields: [{ ...field("detail", "SHORT_TEXT", "Detail"), conditionUnsupported: false, ruleSummary: "Shown when 'Kind' has an answer" }] };
    expect(renderToStaticMarkup(<PublicFormView form={ruled} preview />)).toContain("Staff note: Shown when");
    expect(renderToStaticMarkup(<PublicFormView form={ruled} />)).not.toContain("Staff note:");
  });

  it("never shows the staff note on the public page", () => {
    expect(renderToStaticMarkup(<PublicFormView form={form} />)).not.toContain("Staff note:");
  });
});

describe("PublicFormView show or hide rules", () => {
  const option = publicOption("Private");
  const plain = (key: string, type: string, over: Record<string, unknown> = {}) => ({ ...field(key, type, key), conditionUnsupported: false, ...over });
  const ruled = plain("detail", "SHORT_TEXT", { requiredMark: true, condition: { fieldKey: "kind", operator: "equals", value: "Private" } });
  const rules: PublicFormPageForm = {
    ...form,
    fields: [
      plain("kind", "SINGLE_CHOICE", { options: [option] }),
      plain("list", "MULTIPLE_CHOICE", { options: [option] }),
      plain("pick", "DROPDOWN", { options: [option] }),
      plain("long", "LONG_TEXT"),
      plain("file", "FILE_UPLOAD"),
      ruled,
    ],
  };

  it("wraps only a question with a rule, and keeps its required star without the browser requiring it", () => {
    const html = renderToStaticMarkup(<PublicFormView form={rules} />);
    expect(html).toContain('<fieldset role="none" class="pub-rule pub-cell" data-rule-key="detail">');
    expect(html.split("data-rule-key").length - 1).toBe(1);
    expect(html).toContain("detail<span aria-hidden=\"true\"> *</span>");
    expect(html).not.toContain("required=");
  });

  it("adds no wrapper in the staff preview", () => {
    expect(renderToStaticMarkup(<PublicFormView form={rules} preview />)).not.toContain("data-rule-key");
  });

  it("names every control as the rules script reads it", () => {
    const html = renderToStaticMarkup(<PublicFormView form={rules} />);
    for (const key of ["kind", "list", "pick", "long", "detail"]) expect(html).toContain('name="' + answerInputName(key) + '"');
    expect(html).toContain('name="' + fileInputName("file") + '"');
  });
});

const PAGE: PagingState = {
  mode: "page", pageKey: "p2", title: "About you", position: 2, total: 3, percent: 67, hasBack: true, backHref: "/f/pub-made-up-1",
  primary: "continue", primaryLabel: "Continue", stopped: false, pageKeys: ["company"], known: {}, reviewTitle: "Review and submit",
  reviewIntro: null, submitLabel: "Submit",
};

describe("PublicFormView layout and pages", () => {
  it("puts every question in a grid cell with its width, and a new row where asked", () => {
    const wide = { ...form, fields: [{ ...field("a", "SHORT_TEXT", "A"), layoutWidth: 50 }, { ...field("b", "SHORT_TEXT", "B"), layoutWidth: 50, validation: { layoutBreakBefore: true } as never }, field("c", "SHORT_TEXT", "C")] };
    const html = renderToStaticMarkup(<PublicFormView form={wide} />);
    expect(html).toContain('class="pub-cells"');
    expect(html).toContain('class="pub-cell pub-w-50"');
    expect(html).toContain('class="pub-cell pub-w-50 pub-new"');
    expect(html).toContain('class="pub-cell"');
  });

  it("posts a page's own questions as its scope, and its main button goes to the step route", () => {
    const html = renderToStaticMarkup(<PublicFormView form={{ ...form, draftToken: "tok", paging: PAGE }} />);
    expect(html).toContain('name="scope" value="page"');
    expect(html).toContain('name="page" value="p2"');
    expect(html).toContain('name="pageKeys" value="company"');
    expect(html).toContain('action="/f/pub-made-up-1/step"');
    expect(html).toContain("Page 2 of 3");
    expect(html).toContain("About you");
  });

  it("the last page posts to submit, so Enter submits there", () => {
    const html = renderToStaticMarkup(<PublicFormView form={{ ...form, paging: { ...PAGE, primary: "submit", primaryLabel: "Submit" } }} />);
    expect(html).toContain('action="/f/pub-made-up-1/submit"');
  });

  it("takes Continue away while a stop block shows on the page", () => {
    const html = renderToStaticMarkup(<PublicFormView form={{ ...form, paging: { ...PAGE, stopped: true } }} />);
    expect(html).not.toContain("data-advance");
  });

  it("shows the review step with an Edit link per page, and posts nothing but its tokens", () => {
    const sections = [{ pageKey: null, title: "Page 1", href: "/f/pub-made-up-1?draft=tok", entries: [{ key: "company", label: "Company", value: "Kopi Lane", blank: false }] }];
    const review = { ...PAGE, mode: "review" as const, pageKey: null, primary: "submit" as const, primaryLabel: "Submit", pageKeys: [] };
    const html = renderToStaticMarkup(<PublicFormView form={{ ...form, fields: [], draftToken: "tok", paging: review, reviewSections: sections }} />);
    expect(html).toContain('name="scope" value="review"');
    expect(html).toContain("Kopi Lane");
    expect(html).toContain('aria-label="Edit Page 1"');
    expect(html).not.toContain('name="pageKeys"');
  });

  it("shows the firm's logo instead of the Oakportal mark, and no mark at all when the form hides the logo", () => {
    const withLogo = renderToStaticMarkup(<PublicFormView form={{ ...form, frame: { logo: "firm", showFooter: true, firmName: "Kopi Lane" } }} />);
    expect(withLogo).toContain('src="/f/pub-made-up-1/logo"');
    expect(withLogo).not.toContain("<b>Oakportal</b>");
    const none = renderToStaticMarkup(<PublicFormView form={{ ...form, frame: { logo: "none", showFooter: true, firmName: "Kopi Lane" } }} />);
    expect(none).not.toContain("Oakportal");
    expect(none).not.toContain("/logo");
  });

  it("leaves a HIDDEN question out of the grid", () => {
    const html = renderToStaticMarkup(<PublicFormView form={{ ...form, fields: [field("ref", "HIDDEN", "Ref"), field("a", "SHORT_TEXT", "A")] }} />);
    expect(html.split('class="pub-cell"').length - 1).toBe(1);
  });
});

describe("PublicFormView content blocks and saved link", () => {
  const info = (kind: "heading" | "text", level: 1 | 2 | 3 | null, title: string | null, body: string | null) => ({
    kind, level, title, body: body ? { kind: "text" as const, text: body } : null, url: null, tint: null, bare: false, inline: false, padding: null, invalidUrl: false,
  });
  const heading = { ...field("h1", "PARAGRAPH", "Your company"), conditionUnsupported: false, inputType: "info_heading_2", info: info("heading", 2, "Your company", null) };
  const asked = { ...field("company", "SHORT_TEXT", "Company"), conditionUnsupported: false };
  const note = { ...field("note", "PARAGRAPH", "Note"), conditionUnsupported: false, info: info("text", null, null, "Read this first.") };

  it("draws a heading above a card holding the questions after it, and a stand-alone note outside the card", () => {
    const out = renderToStaticMarkup(<PublicFormView form={{ ...form, fields: [note, heading, asked] }} />);
    expect(out).toContain("Read this first.");
    expect(out).toContain('<h3 class="pub-heading pub-heading-2">Your company</h3>');
    expect(out.indexOf("pub-heading")).toBeLessThan(out.indexOf("pub-card"));
    expect(out.indexOf("pub-card")).toBeLessThan(out.indexOf("Company</label>"));
    expect(out.indexOf("Read this first.")).toBeLessThan(out.indexOf("pub-group"));
  });

  it("tells staff, in the preview only, that help text is hidden because the tooltip is off", () => {
    const hidden = { ...asked, helpText: "Staff wording", helpTextHidden: true };
    const preview = renderToStaticMarkup(<PublicFormView form={{ ...form, fields: [hidden] }} preview />);
    expect(preview).toContain("help text that is hidden because its tooltip is switched off");
    expect(preview).not.toContain("Staff wording");
    const pub = renderToStaticMarkup(<PublicFormView form={{ ...form, fields: [hidden] }} />);
    expect(pub).not.toContain("Staff note");
    expect(pub).not.toContain("Staff wording");
  });

  it("shows the saved link card outside the answers form, with the expiry day and the email form", () => {
    const out = renderToStaticMarkup(
      <PublicFormView form={{ ...form, fields: [], resumeUrl: "https://forms.example.test/f/x?draft=t", resumeExpiresText: "15 Jan 2027", draftToken: "t" }} />,
    );
    expect(out).toContain("Your answers are kept until 15 Jan 2027.");
    expect(out).toContain('action="/f/pub-made-up-1/email-draft"');
    const mainForm = out.indexOf('class="pub-form"');
    expect(out.indexOf("/email-draft")).toBeLessThan(mainForm);
  });
});

describe("PublicFormView rules", () => {
  it("hands the rules the dropdown's choices, so a typed wording is read as its stored value in the browser", () => {
    const dropdown = { ...field("cur", "DROPDOWN", "Currency"), options: [publicOption("SGD", "SGD - Singapore Dollar")] };
    const tree = PublicFormView({ form: { ...form, fields: [dropdown, field("company", "SHORT_TEXT", "Company")] } });
    const rules = findElement<{ fields: Parameters<typeof readRuleAnswers>[1] }>(tree, PublicFormRules)!;
    const answers = readRuleAnswers([{ name: "answer:cur", type: "text", value: "SGD - Singapore Dollar" }], rules.props.fields, new Set());
    expect(answers.cur).toBe("SGD");
  });
});

describe("PublicFormView repeating section", () => {
  const plain = (key: string, type: string, over: Record<string, unknown> = {}) => ({ ...field(key, type, key), conditionUnsupported: false, ...over });
  const section = (validation: Record<string, unknown>) => [
    plain("dirs", "PAGE_BREAK", { label: "Directors", inputType: "repeat_start", validation: readFieldValidation(validation) }),
    plain("name", "SHORT_TEXT", { label: "Full name" }),
    plain("shares", "SHORT_TEXT", { label: "Shares" }),
    plain("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" }),
    plain("after", "SHORT_TEXT", { label: "After" }),
  ];
  const pageWith = (validation: Record<string, unknown>, answers: Record<string, unknown>) => ({ ...form, fields: section(validation), answers });

  it("draws numbered entries with their own control names, the add button, and the total, all as plain HTML (no script)", () => {
    const html = renderToStaticMarkup(
      <PublicFormView form={pageWith({ repeatItemLabel: "Director", repeatAddLabel: "Add a director", repeatTotalFieldKey: "shares", repeatTotalSuffix: "%", repeatTotalTarget: 100 }, { name: ["Ann", "Bo"], shares: ["60", "30"] })} />,
    );
    expect(html).toContain("Director 1");
    expect(html).toContain("Director 2");
    expect(html).toContain('name="answer:name#1"');
    expect(html).toContain('name="repeat:dirs" value="2"');
    expect(html).toContain("Add a director");
    expect(html).toContain('formAction="/f/pub-made-up-1/entries"');
    expect(html).toContain("Total: 90%");
    expect(html).toContain("This should add up to 100%.");
    expect(html).toContain('name="answer:after"');
  });

  it("offers no Remove at the fewest entries and no add at the most", () => {
    const one = renderToStaticMarkup(<PublicFormView form={pageWith({ repeatMinItems: 1, repeatMaxItems: 2 }, { name: ["Ann"] })} />);
    expect(one).not.toContain("Remove Entry 1");
    expect(one).toContain("Add row");
    const two = renderToStaticMarkup(<PublicFormView form={pageWith({ repeatMinItems: 1, repeatMaxItems: 2 }, { name: ["Ann", "Bo"] })} />);
    expect(two).toContain("Remove Entry 2");
    expect(two).not.toContain("Add row");
  });

  it("marks the entry that is wrong and the line about the number of entries", () => {
    const wrong = { ...pageWith({}, { name: ["Ann", ""] }), fieldErrors: { "name#1": "This question is required.", dirs: "Add at least 3 entries." } };
    const html = renderToStaticMarkup(<PublicFormView form={wrong} />);
    expect(html).toContain("This question is required.");
    expect(html).toContain("Add at least 3 entries.");
  });
});
