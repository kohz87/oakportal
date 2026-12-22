import { ID_NUMBER_KEPT_NOTE } from "@/lib/forms/id-number-kept-note";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormRepeatEntry } from "./PublicFormRepeatEntry";

describe("PublicFormRepeatEntry", () => {

  const field = (over: Partial<Omit<PublicFormField, "validation">> & { validation?: unknown }): PublicFormField => ({
    id: "id-" + (over.key ?? "x"),
    key: "x",
    type: "SHORT_TEXT",
    label: null,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    ...over,
  }) as PublicFormField;
  const section = readRepeatSections([
    field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatItemLabel: "Director" } }),
    field({ key: "name", label: "Name" }),
    field({ key: "pid", label: "ID number", isIdNumber: true }),
    field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
  ])[0]!;
  
  function render(props: Partial<Parameters<typeof PublicFormRepeatEntry>[0]> = {}) {
    return renderToStaticMarkup(
      <PublicFormRepeatEntry
        section={section}
        entry={1}
        answers={{ name: ["Ann", "Bo"] }}
        fieldErrors={{}}
        idState={{}}
        uploadUrl="/u"
        entriesUrl="/e"
        canRemove
        ruleKeys={new Set()}
        {...props}
      />,
    );
  }

  it("numbers the entry and uses the entry key for its questions", () => {
    const html = render();
    expect(html).toContain("Director 2");
    expect(html).toContain('name="answer:name#1"');
    expect(html).toContain('value="Bo"');
    expect(html).toContain('id="pf-rep-dirs-1"');
  });

  it("wraps a question with a rule in a fieldset keyed by the entry", () => {
    expect(render({ ruleKeys: new Set(["name"]) })).toContain('data-rule-key="name#1"');
    expect(render()).not.toContain("data-rule-key");
  });

  it("names the entry in the Remove button", () => {
    expect(render()).toContain('aria-label="Remove Director 2"');
    expect(render({ canRemove: false })).not.toContain("Remove");
  });

  it("says the stored ID keeps the one given, and shows the error for a cleared one", () => {
    const stored = render({ idState: { pid: ["none", "stored"] } });
    expect(stored).toContain(ID_NUMBER_KEPT_NOTE);
    const cleared = render({ idState: { pid: ["none", "cleared"] } });
    expect(cleared).toContain("Enter your ID number again.");
  });

  it("puts each question in a cell with its own width and new-row setting", () => {
    const wide = readRepeatSections([
      field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" }),
      field({ key: "first", label: "First", layoutWidth: 50 }),
      field({ key: "last", label: "Last", layoutWidth: 50, validation: { layoutBreakBefore: true } }),
      field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
    ])[0]!;
    const html = render({ section: wide, answers: {} });
    expect(html).toMatch(/class="pub-cell pub-w-50"/);
    expect(html).toMatch(/class="pub-cell pub-w-50 pub-new"/);
  });
});
