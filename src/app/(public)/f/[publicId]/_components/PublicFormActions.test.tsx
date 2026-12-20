import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PagingState } from "../_lib/build-form-page-view";
import { PublicFormActions } from "./PublicFormActions";

const MIDDLE: PagingState = {
  mode: "page", pageKey: "p2", title: "About you", position: 2, total: 3, percent: 67, hasBack: true, backHref: "/f/x",
  primary: "continue", primaryLabel: "Continue", stopped: false, pageKeys: ["email"], known: {}, reviewTitle: "Check your answers",
  reviewIntro: null, submitLabel: "Submit",
};

function html(extra: Partial<PagingState> = {}, canSave = true): string {
  return renderToStaticMarkup(
    <PublicFormActions formKey="pub-1" submitUrl="/f/x/submit" saveUrl="/f/x/save-draft" stepUrl="/f/x/step" canSave={canSave} paging={{ ...MIDDLE, ...extra }} />,
  );
}

describe("PublicFormActions on a paged form", () => {
  it("shows the primary action and Back on a middle page", () => {
    const out = html();
    expect(out).toContain("Continue");
    expect(out).toContain('value="back"');
  });

  it("Back is sent without checks and names its step", () => {
    const out = html();
    expect(out).toMatch(/name="go"[^>]*value="back"|value="back"[^>]*name="go"/);
    expect(out).toMatch(/formnovalidate/i);
  });

  it("shows no Back on the first page", () => {
    expect(html({ hasBack: false, backHref: null })).not.toContain('value="back"');
  });

  it("shows Save only when saving is allowed", () => {
    expect(html({}, true)).toContain("Save and continue later");
    expect(html({}, false)).not.toContain("Save and continue later");
  });

  it("puts the primary action first, then save, then Back", () => {
    const out = html();
    const primary = out.indexOf("Continue");
    const save = out.indexOf("Save and continue later");
    const back = out.indexOf('value="back"');
    expect(primary).toBeGreaterThan(-1);
    expect(primary).toBeLessThan(save);
    expect(save).toBeLessThan(back);
  });

  it("the last page's primary action is Submit", () => {
    expect(html({ primary: "submit", primaryLabel: "Submit" })).toContain("Submit");
  });

  it("offers no main button while a stop block that nothing on the page can clear shows", () => {
    expect(html({ stopped: true })).not.toContain("data-advance");
  });
});

describe("PublicFormActions on a form with one page", () => {
  it("uses the form's own wording for Submit", () => {
    const out = renderToStaticMarkup(<PublicFormActions formKey="pub-1" submitUrl="/f/x/submit" saveUrl="/f/x/save-draft" canSave={false} submitLabel="Send declaration" />);
    expect(out).toContain("Send declaration");
  });
  it("says Submit when the form has no wording of its own", () => {
    expect(renderToStaticMarkup(<PublicFormActions formKey="pub-1" submitUrl="/f/x/submit" saveUrl="/f/x/save-draft" canSave={false} />)).toContain("Submit");
  });
});
