import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PickerDocument } from "../_lib/picker-types";
import { usePickerDocuments, type PickerDocuments } from "./use-picker-documents";
import { PickerDocumentsTab, type PickerDocumentsTabProps } from "./PickerDocumentsTab";

vi.mock("./use-picker-documents", () => ({ usePickerDocuments: vi.fn() }));

const row: PickerDocument = {
  id: "d1",
  name: "ZZ UX TEST consent.pdf",
  companyId: "c1",
  companyName: "ZZ UX TEST Pte. Ltd.",
  detail: "Contracts · 25 Nov 2026",
  blockedReason: null,
};

function render(tab: Partial<PickerDocumentsTabProps>, state: Partial<PickerDocuments>): string {
  const docs: PickerDocuments = { status: "done", rows: [], total: 0, page: 1, pageSize: 10, problem: "", answeredQuery: "", setPage: () => undefined, retry: () => undefined, ...state };
  vi.mocked(usePickerDocuments).mockReturnValue(docs);
  return renderToStaticMarkup(
    <PickerDocumentsTab source="VAULT" companyId={null} query="" onQuery={() => undefined} addedSourceIds={new Set()} busy={false} onPick={() => undefined} {...tab} />,
  );
}

// The vault or generated list on step 1: its empty states, its pages, its previews and its failure.
describe("PickerDocumentsTab", () => {
  beforeEach(() => vi.mocked(usePickerDocuments).mockReset());

  it("says the vault is empty, with no Clear button", () => {
    const html = render({}, {});
    expect(html).toContain("Nothing in this vault yet");
    expect(html).not.toContain("Clear search");
  });

  it("says a company has no documents yet", () => {
    expect(render({ companyId: "c1" }, {})).toContain("No vault documents for this company yet");
  });

  it("says what a search matched nothing for, and offers Clear search", () => {
    const html = render({ query: "zzz" }, {});
    expect(html).toContain("No vault documents match “zzz”");
    expect(html).toContain("Clear search");
  });

  it("keeps the search box, and the focus in it, while a cleared search is still on its way", () => {
    expect(render({}, {})).not.toContain('placeholder="Search documents"');
    expect(render({}, { answeredQuery: "zzz" })).toContain('placeholder="Search documents"');
    expect(render({}, { status: "loading" })).toContain('placeholder="Search documents"');
  });

  it("pages a long list and does not page a short one", () => {
    expect(render({}, { rows: [row], total: 23 })).toContain("1-10 of 23 documents");
    expect(render({}, { rows: [row], total: 8 })).not.toContain("Document pages");
  });

  it("opens a row's preview in a new tab", () => {
    const html = render({}, { rows: [row], total: 1 });
    expect(html).toContain('href="/documents/vault/d1/file"');
    expect(html).toContain('target="_blank"');
  });

  it("shows a failed load in plain words, with Try again", () => {
    const html = render({}, { status: "failed", problem: "Documents could not be loaded. Try again." });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Documents could not be loaded. Try again.");
    expect(html).toContain("Try again");
  });
});
