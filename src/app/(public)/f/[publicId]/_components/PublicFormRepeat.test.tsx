import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormRepeat } from "./PublicFormRepeat";

describe("PublicFormRepeat", () => {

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
  const start = (validation: Record<string, unknown>) => field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors", validation });
  const end = field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" });
  const name = field({ key: "name", label: "Name", isRequired: true });
  
  function render(validation: Record<string, unknown>, answers: Record<string, unknown>, fieldErrors: Record<string, string> = {}) {
    const section = readRepeatSections([start(validation), name, end])[0]!;
    return renderToStaticMarkup(
      <PublicFormRepeat section={section} answers={answers} fieldErrors={fieldErrors} idState={{}} entriesUrl="/f/abc/entries" uploadUrl="/f/abc/upload" ruleKeys={new Set()} />,
    );
  }

  it("numbers two entries with the item label", () => {
    const html = render({ repeatItemLabel: "Director", repeatMaxItems: 5 }, { name: ["Ann", "Bo"] });
    expect(html).toContain("Director 1");
    expect(html).toContain("Director 2");
  });

  it("names each entry's control with its entry number", () => {
    const html = render({}, { name: ["Ann", "Bo"] });
    expect(html).toContain('name="answer:name#0"');
    expect(html).toContain('name="answer:name#1"');
  });

  it("posts the count as a hidden input", () => {
    expect(render({}, { name: ["Ann", "Bo"] })).toContain('name="repeat:dirs" value="2"');
  });

  it("shows Remove only above the fewest entries", () => {
    const atMin = render({ repeatMinItems: 1 }, { name: ["Ann"] });
    expect(atMin).not.toContain("remove:dirs:0");
    const above = render({ repeatMinItems: 1 }, { name: ["Ann", "Bo"] });
    expect(above).toContain("remove:dirs:1");
  });

  it("hides the add button at the most entries", () => {
    expect(render({ repeatMaxItems: 2 }, { name: ["Ann", "Bo"] })).not.toContain("add:dirs");
    const html = render({ repeatMaxItems: 3, repeatAddLabel: "Add a director" }, { name: ["Ann"] });
    expect(html).toContain("add:dirs");
    expect(html).toContain("Add a director");
    expect(html).toContain('formAction="/f/abc/entries"');
    expect(html).toContain("formNoValidate");
  });

  it("shows a section error with role alert", () => {
    const html = render({}, {}, { dirs: "Add at least 1 entry." });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Add at least 1 entry.");
  });

  it("renders nothing for an upload inside the section", () => {
    const section = readRepeatSections([start({}), field({ key: "pic", type: "FILE_UPLOAD" }), end])[0]!;
    const html = renderToStaticMarkup(
      <PublicFormRepeat section={section} answers={{}} fieldErrors={{}} idState={{}} entriesUrl="/e" uploadUrl="/u" ruleKeys={new Set()} />,
    );
    expect(html).not.toContain("pic#0");
  });

  it("reads a legacy single-row answer as entry 1", () => {
    const html = render({}, { name: "Ann" });
    expect(html).toContain('value="Ann"');
    expect(html).not.toContain("answer:name#1");
  });

  it("gives a blank control for a null hole in an imported array", () => {
    const html = render({}, { name: ["Ann", null, "Cy"] });
    expect(html).toContain('name="answer:name#1"');
  });

  it("shows a question's rule note and warning to staff in the preview, and nothing to a respondent", () => {
    const ruled = field({ key: "name", label: "Name", ruleSummary: "Shown when Kind is Corporate", conditionUnsupported: true } as never);
    const section = readRepeatSections([start({}), ruled, end])[0]!;
    const draw = (preview: boolean) =>
      renderToStaticMarkup(
        <PublicFormRepeat section={section} answers={{ name: ["Ann"] }} fieldErrors={{}} idState={{}} entriesUrl="/f/abc/entries" uploadUrl="/f/abc/upload" ruleKeys={new Set()} preview={preview} />,
      );
    expect(draw(true)).toContain("Staff note: Shown when Kind is Corporate");
    expect(draw(true)).toContain("cannot check");
    expect(draw(false)).not.toContain("Staff note");
  });

  it("posts back the stamp of the saved ID numbers the page was drawn with", () => {
    const section = readRepeatSections([start({}), name, end])[0]!;
    const html = renderToStaticMarkup(
      <PublicFormRepeat section={section} answers={{ name: ["Ann"] }} fieldErrors={{}} idState={{}} idStamp="abc123" entriesUrl="/f/abc/entries" uploadUrl="/f/abc/upload" ruleKeys={new Set()} />,
    );
    expect(html).toContain('name="idstamp:dirs" value="abc123"');
  });
});
