import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ImportRecordCard } from "./ImportRecordCard";

vi.mock("./ImportProgressPanel", () => ({ ImportProgressPanel: () => null }));
vi.mock("./ImportNowForm", () => ({ ImportNowForm: () => null }));
vi.mock("./PreviewForm", () => ({ PreviewForm: () => null }));
vi.mock("./RestoreTemplateFilesForm", () => ({ RestoreTemplateFilesForm: () => null }));
vi.mock("@/app/(staff)/_shared/RefreshWhileRunning", () => ({ RefreshWhileRunning: () => null }));
vi.mock("./RemoveFileButton", () => ({ RemoveFileButton: () => null }));
vi.mock("./DeleteEntryButton", () => ({ DeleteEntryButton: () => null }));

const base = {
  id: "i1",
  fileName: "kopi-lane.zip",
  sizeText: "2 MB",
  createdAt: "2026-12-01T02:00:00.000Z",
  sha256Short: "abc123",
  status: "UPLOADED",
  restoring: false,
  errorCode: null,
  notes: [],
  hasFile: false,
  previewBlockedReason: null,
  dryRunReport: null,
  importBlockedReason: null,
  progress: null,
};

describe("ImportRecordCard status for a removed file", () => {
  it("shows File removed, not Uploaded, when an uploaded file has been removed", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={base as never} />);
    expect(html).toContain("File removed");
    expect(html).not.toContain(">Uploaded<");
  });

  it("shows File removed for a previewed file that has been removed", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={{ ...base, status: "PREVIEWED" } as never} />);
    expect(html).toContain("File removed");
  });

  it("keeps Done for a finished import, even when its file is gone", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={{ ...base, status: "DONE" } as never} />);
    expect(html).toContain("Done");
    expect(html).not.toContain("File removed");
  });

  it("shows Uploaded while the file is still there", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={{ ...base, hasFile: true } as never} />);
    expect(html).toContain("Uploaded");
  });
});

describe("ImportRecordCard removed-file wording", () => {
  it("does not say a report is kept when there is none", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={base as never} />);
    expect(html).not.toContain("The report is kept");
    expect(html).toContain("Upload or pick the backup again to preview it.");
  });

  it("says the report is kept when the page shows one", () => {
    const html = renderToStaticMarkup(<ImportRecordCard view={{ ...base, status: "PREVIEWED", dryRunReport: { ok: true } } as never} />);
    expect(html).toContain("The report is kept");
  });
});
