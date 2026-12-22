import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { diffHtml } from "@/lib/diff/diff-html";
import type { HistoryView } from "./history-types";
import { RestoreBar } from "./RestoreBar";
import { VersionHistory, type VersionHistoryProps } from "./VersionHistory";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined, replace: () => undefined }) }));

const VERSIONS = [3, 2, 1].map((number) => ({ number, what: number === 1 ? "Before history began" : "Saved", who: number === 1 ? null : "ZZ Priya", at: new Date("2026-12-2" + number + "T01:24:00Z") }));
const VIEW: HistoryView = { selected: 2, compared: 3, page: 1, show: "compare" };
const html = (props: Partial<VersionHistoryProps> = {}) =>
  renderToStaticMarkup(<VersionHistory baseHref="/zz/history" versions={VERSIONS} current={3} view={VIEW} changes={[]} rows={diffHtml("<p>The directors passed it.</p>", "<p>The members passed it.</p>")} {...props} />);

describe("VersionHistory", () => {
  it("lists who, when and what, marks the chosen version, and links each to its comparison", () => {
    const page = html();
    expect(page).toContain("Version 3 · current");
    expect(page).toContain("ZZ Priya, 23 Dec 2026, 09:24");
    expect(page).toMatch(/href="\/zz\/history\?version=1&amp;with=3&amp;page=1&amp;show=compare"/);
    expect(page.match(/hist-version on"[^>]*aria-current="true"|aria-current="true"[^>]*hist-version on"/g)).toHaveLength(1);
    expect(page).toContain("<span>21 Dec 2026, 09:24</span>");
  });

  it("marks the words removed and added, and escapes what the text holds", () => {
    expect(html()).toContain("The <del>directors</del><ins>members</ins> passed it.");
    const page = html({ rows: [{ kind: "added", before: null, after: { look: "p", text: "<script>", format: "" }, parts: [{ kind: "added", text: "<script>" }], formatOnly: false }] });
    expect(page).toContain("<ins>&lt;script&gt;</ins>");
  });

  it("names a change that has no words: a blank line, a line, a picture, formatting", () => {
    const page = html({ rows: diffHtml("<p>A</p><hr>", "<p><strong>A</strong></p><p></p>") });
    expect(page).toContain("Formatting changed");
    expect(page).toContain("<del>Line across the page</del>");
    expect(page).toContain("<ins>Blank line</ins>");
    expect(html({ rows: diffHtml("<p>A</p>", '<p>A</p><p><img src="data:image/png;base64,AA"></p>') })).toContain("<ins>Picture</ins>");
  });

  it("says when nothing in the wording differs, and shows the settings that do", () => {
    const page = html({ rows: diffHtml("<p>A</p>", "<p>A</p>"), changes: [{ label: "Page size", before: "A4", after: "Letter" }, { label: "Description", before: null, after: "New" }] });
    expect(page).toContain("The wording is the same in both versions.");
    expect(page).toContain("<dt>Page size</dt><dd><del>A4</del><ins>Letter</ins></dd>");
    expect(page).toContain("<dt>Description</dt><dd><ins>New</ins></dd>");
  });

  it("shows what stands in for the wording when it cannot be compared", () => {
    const page = html({ rows: null, children: <p>Download both</p> });
    expect(page).toContain("Download both");
    expect(page).not.toContain("hist-paper");
  });

  it("the restore bar posts the version and the one the page showed, and is off with its reason", () => {
    const bar = (allowed: boolean) => renderToStaticMarkup(<RestoreBar action={async () => ({})} id="t1" version={2} seenVersion={3} hint="ZZ why" allowed={allowed} />);
    expect(bar(true)).toContain('name="version" value="2"');
    expect(bar(true)).toContain('name="seenVersion" value="3"');
    expect(bar(true)).not.toContain("disabled");
    expect(bar(false)).toContain("disabled");
    expect(bar(false)).toContain("ZZ why");
  });
});
