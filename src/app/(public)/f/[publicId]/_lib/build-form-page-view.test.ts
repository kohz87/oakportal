import { publicOption } from "../../../../../../tests/helpers/public-option";
import { describe, expect, it } from "vitest";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { buildFormPageView, type BuildFormPageViewInput } from "./build-form-page-view";

function field(key: string, type = "SHORT_TEXT", extra: Partial<PublicFormField> = {}): PublicFormField {
  return { id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra };
}
function brk(key: string, label: string): PublicFormField {
  return field(key, "PAGE_BREAK", { label });
}
function base(fields: PublicFormField[], extra: Partial<BuildFormPageViewInput> = {}): BuildFormPageViewInput {
  return {
    fields, answers: {}, storedFiles: [], settings: readFormSettings({}), publicId: "pub-1", draftToken: null, linkToken: null,
    pageParam: null, review: false, fieldErrors: {}, ...extra,
  };
}
const THREE = [field("a"), brk("p2", "Two"), field("b"), brk("p3", "Three"), field("c")];

describe("buildFormPageView", () => {
  it("one page with no review step is the whole form, with no paging", () => {
    const view = buildFormPageView(base([field("a"), field("b")]));
    expect(view.paging).toBeNull();
    expect(view.fields.map((f) => f.key)).toEqual(["a", "b"]);
  });

  it("three pages show the first page's fields at position 1 of 3", () => {
    const view = buildFormPageView(base(THREE));
    expect(view.fields.map((f) => f.key)).toEqual(["a"]);
    expect(view.paging).toMatchObject({ mode: "page", position: 1, total: 3, percent: 33, hasBack: false, primary: "continue", primaryLabel: "Continue" });
  });

  it("a page whose questions are all hidden is left out of the total", () => {
    const fields = [field("ask", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] }), brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: { fieldKey: "ask", equals: "yes" } }), brk("p3", "Three"), field("c")];
    const view = buildFormPageView(base(fields, { answers: { ask: "no" } }));
    expect(view.paging).toMatchObject({ total: 2, primary: "continue" });
  });

  it("a ?page for a hidden page opens the next visible page", () => {
    const fields = [field("ask", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] }), brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: { fieldKey: "ask", equals: "yes" } }), brk("p3", "Three"), field("c")];
    const view = buildFormPageView(base(fields, { answers: { ask: "no" }, draftToken: "tok", pageParam: "p2" }));
    expect(view.paging?.pageKey).toBe("p3");
  });

  it("a page past a stop block opens the stop page and is marked stopped", () => {
    const stop = field("stop", "PARAGRAPH", { validation: { infoStopsProgress: true } as never });
    const fields = [field("a"), brk("p2", "Two"), stop, brk("p3", "Three"), field("c")];
    const view = buildFormPageView(base(fields, { draftToken: "tok", pageParam: "p3" }));
    expect(view.paging).toMatchObject({ pageKey: "p2", stopped: true });
  });

  it("a notice in a section that reads a hidden question's old answer does not stop the form", () => {
    const ask = field("ask", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] });
    const why = field("why", "SHORT_TEXT", { condition: { fieldKey: "ask", equals: "yes" } });
    const stop = field("stop", "PARAGRAPH", { validation: { infoStopsProgress: true } as never, condition: { fieldKey: "why", equals: "x" } });
    const fields = [brk("p1", "One"), ask, why, brk("p2", "Two"), field("s", "PAGE_BREAK", { inputType: "repeat_start" }), field("nm"), stop, field("e", "PAGE_BREAK", { inputType: "repeat_end" }), brk("p3", "Three"), field("c")];
    const open = (answers: Record<string, unknown>) => buildFormPageView(base(fields, { answers: { ...answers, why: "x", nm: ["ZZ"], s: "1" }, draftToken: "tok", pageParam: "p3" }));
    expect(open({ ask: "no" }).paging?.stopped).toBeFalsy();
    expect(open({ ask: "yes" }).paging?.stopped).toBe(true);
  });

  it("a review step on a single page gives two steps and Review answers as the primary action", () => {
    const view = buildFormPageView(base([field("a")], { settings: readFormSettings({ completion: { reviewStep: true } }) }));
    expect(view.paging).toMatchObject({ total: 2, primary: "review", primaryLabel: "Review answers" });
  });

  it("the review step opens with sections once a draft exists", () => {
    const view = buildFormPageView(base(THREE, {
      settings: readFormSettings({ completion: { reviewStep: true } }), draftToken: "tok", review: true, answers: { a: "x" },
    }));
    expect(view.paging?.mode).toBe("review");
    expect(view.fields).toEqual([]);
    expect(view.reviewSections?.map((s) => s.title)).toEqual(["Page 1", "Two", "Three"]);
  });

  it("review=1 without a draft opens page 1", () => {
    const view = buildFormPageView(base(THREE, { settings: readFormSettings({ completion: { reviewStep: true } }), review: true }));
    expect(view.paging).toMatchObject({ mode: "page", pageKey: null });
  });

  it("carries the saved answer a rule on this page reads, and never an ID object", () => {
    const fields = [field("ask", "SINGLE_CHOICE"), brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: { fieldKey: "ask", equals: "yes" } }), field("nric", "SHORT_TEXT", { isIdNumber: true })];
    const view = buildFormPageView(base(fields, { answers: { ask: "yes", nric: { masked: "S****1A", encrypted: "x" } }, draftToken: "tok", pageParam: "p2" }));
    expect(view.paging?.known).toEqual({ ask: "yes" });
  });

  it("carries a choice with Other text as its picked value, a hidden question's default, and a list without ID text", () => {
    const rule = (key: string) => ({ fieldKey: key, equals: "other" });
    const fields = [
      field("pick", "SINGLE_CHOICE"), field("src", "HIDDEN", { validation: { defaultValue: "other" } as never }), field("ids", "SHORT_TEXT"),
      brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: rule("pick") }), field("c", "SHORT_TEXT", { condition: rule("src") }), field("d", "SHORT_TEXT", { condition: rule("ids") }),
    ];
    const answers = { pick: { value: "other", detailText: "Made up" }, ids: [{ masked: "S****1A", encrypted: "x" }, "other"] };
    const view = buildFormPageView(base(fields, { answers, draftToken: "tok", pageParam: "p2" }));
    expect(view.paging?.known).toEqual({ pick: "other", src: "other", ids: ["", "other"] });
  });

  it("shows an always-today date as today on the review step", () => {
    const fields = [field("since", "SHORT_TEXT", { inputType: "date", validation: { alwaysDefaultToday: true } as never }), brk("p2", "Two"), field("b")];
    const view = buildFormPageView(base(fields, { answers: { since: "2020-01-02" }, draftToken: "tok", review: true, settings: readFormSettings({ completion: { reviewStep: true } }) }));
    const shown = view.reviewSections?.[0]?.entries[0]?.value ?? "";
    expect(shown).not.toContain("2020");
  });

  it("shows a read-only question as its default on the review step when the draft holds it blank", () => {
    const locked = field("country", "SHORT_TEXT", { label: "Country", isReadOnly: true, validation: { defaultValue: "Singapore" } as never });
    const view = buildFormPageView(base([locked, brk("p2", "Two"), field("b")], { answers: { country: "" }, draftToken: "tok", review: true, settings: readFormSettings({ completion: { reviewStep: true } }) }));
    expect(view.reviewSections?.[0]?.entries[0]?.value).toContain("Singapore");
  });

  it("keeps the main button on a page whose stop block depends on an answer on that page, so changing the answer can clear it", () => {
    const stop = field("stop", "PARAGRAPH", { validation: { infoStopsProgress: true } as never, condition: { fieldKey: "ok", equals: "no" } });
    const fields = [field("a"), brk("p2", "Two"), field("ok", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] }), stop, brk("p3", "Three"), field("c")];
    const view = buildFormPageView(base(fields, { draftToken: "tok", pageParam: "p2", answers: { ok: "no" } }));
    expect(view.paging).toMatchObject({ pageKey: "p2", stopped: false });
  });

  it("counts a stored file as an answer when it works out what is hidden", () => {
    const fields = [field("doc", "FILE_UPLOAD"), brk("p2", "Two"), field("why", "SHORT_TEXT", { condition: { fieldKey: "doc", operator: "not_empty" } })];
    const view = buildFormPageView(base(fields, { draftToken: "tok", pageParam: "p2", storedFiles: [{ uploadId: "u", fieldKey: "doc", fileId: "f", name: "a.pdf", sizeBytes: 1000 }] }));
    expect(view.fields.map((f) => f.key)).toEqual(["why"]);
  });

  it("gives the browser every question of the form for its rules, in order", () => {
    const view = buildFormPageView(base(THREE, { draftToken: "tok", pageParam: "p2" }));
    expect(view.paging?.ruleFields?.map((f) => f.key)).toEqual(["a", "p2", "b", "p3", "c"]);
  });

  it("without a saved draft only the first page opens, whatever ?page says", () => {
    const view = buildFormPageView(base(THREE, { pageParam: "p3" }));
    expect(view.paging?.pageKey).toBeNull();
    expect(view.fields.map((f) => f.key)).toEqual(["a"]);
  });

  it("leaves off the page a question that an answer on another page has hidden, so no script is needed to hide it", () => {
    const fields = [field("ask", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] }), brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: { fieldKey: "ask", equals: "yes" } }), field("c")];
    const view = buildFormPageView(base(fields, { draftToken: "tok", pageParam: "p2", answers: { ask: "no" } }));
    expect(view.fields.map((f) => f.key)).toEqual(["c"]);
    expect(view.paging?.pageKeys).toEqual(["c"]);
  });

  it("keeps only the errors of this page's questions", () => {
    const view = buildFormPageView(base(THREE, { fieldErrors: { a: "Needed.", c: "Also needed." } }));
    expect(view.fieldErrors).toEqual({ a: "Needed." });
  });

  it("labels the submit action with the form's own wording, or Submit", () => {
    const own = buildFormPageView(base([field("a"), brk("p2", "Two"), field("b")], { draftToken: "tok", pageParam: "p2", settings: readFormSettings({ completion: { submitLabel: "Send it" } }) }));
    expect(own.paging).toMatchObject({ primary: "submit", primaryLabel: "Send it", submitLabel: "Send it" });
    const plain = buildFormPageView(base([field("a"), brk("p2", "Two"), field("b")], { draftToken: "tok", pageParam: "p2" }));
    expect(plain.paging?.primaryLabel).toBe("Submit");
  });

  it("a repeating section hidden by an answer on an earlier page is left off the page with its questions", () => {
    const ask = field("ask", "SINGLE_CHOICE", { options: [publicOption("yes", "Yes"), publicOption("no", "No")] });
    const fields = [ask, brk("p2", "Two"), field("other"), field("rs", "SHORT_TEXT", { inputType: "repeat_start", condition: { fieldKey: "ask", operator: "equals", value: "yes" } }), field("in1"), field("re", "SHORT_TEXT", { inputType: "repeat_end" })];
    const view = buildFormPageView(base(fields, { answers: { ask: "no" }, draftToken: "tok", pageParam: "p2" }));
    expect(view.fields.map((f) => f.key)).toEqual(["other"]);
    expect(view.paging?.pageKeys).toEqual(["other"]);
  });

  it("a form whose second page is hidden at first is still paged", () => {
    const fields = [field("a"), brk("p2", "Two"), field("b", "SHORT_TEXT", { condition: { fieldKey: "a", operator: "equals", value: "yes" } })];
    const view = buildFormPageView(base(fields, { answers: { a: "no" } }));
    expect(view.paging).toMatchObject({ mode: "page", total: 1, primary: "submit" });
    expect(view.fields.map((f) => f.key)).toEqual(["a"]);
  });

  it("links to another page carry step=1, so going back never shows the welcome-back notice", () => {
    const view = buildFormPageView(base(THREE, { draftToken: "tok", pageParam: "p2" }));
    expect(view.paging?.backHref).toContain("step=1");
  });
});
