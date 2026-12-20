import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DraftFilesCard } from "./DraftFilesCard";

const FILE = { uploadId: "u1", fieldKey: "statement", fileName: "statement.pdf", mimeType: "application/pdf", sizeBytes: 2048 };

describe("DraftFilesCard", () => {
  it("lists each file as a download link to the draft files route", () => {
    const html = renderToStaticMarkup(
      <DraftFilesCard formId="f1" draftId="d1" files={[FILE]} labelOf={() => "Bank statement"} />,
    );
    expect(html).toContain('href="/documents/forms/f1/drafts/d1/files/u1"');
    expect(html).toContain("Bank statement");
    expect(html).toContain("application/pdf");
  });

  it("shows an empty state when the draft has no files", () => {
    const html = renderToStaticMarkup(<DraftFilesCard formId="f1" draftId="d1" files={[]} labelOf={() => null} />);
    expect(html).toContain("No files");
    expect(html).toContain("None were added to this draft yet.");
  });

  it("names a file that has no question label by its stored name", () => {
    const html = renderToStaticMarkup(
      <DraftFilesCard formId="f1" draftId="d1" files={[{ ...FILE, fieldKey: null }]} labelOf={() => null} />,
    );
    expect(html).toContain("statement.pdf");
  });
});
