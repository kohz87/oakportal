import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SettingsSaveRow } from "./SettingsSaveRow";

const base = { pending: false, dirty: true, error: null, onSave: () => {}, onReset: () => {} };

describe("SettingsSaveRow", () => {
  it("disables both buttons when nothing has changed", () => {
    const html = renderToStaticMarkup(<SettingsSaveRow {...base} dirty={false} />);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Save changes<\/button>/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Discard<\/button>/);
  });

  it("shows the save error as an alert", () => {
    const html = renderToStaticMarkup(<SettingsSaveRow {...base} error="Add at least one email address first." />);
    expect(html).toContain('<p class="form-error" role="alert">Add at least one email address first.</p>');
    expect(html).not.toContain("disabled");
  });

  it("disables the buttons while a save is running", () => {
    const html = renderToStaticMarkup(<SettingsSaveRow {...base} pending />);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Save changes<\/button>/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Discard<\/button>/);
  });
});
