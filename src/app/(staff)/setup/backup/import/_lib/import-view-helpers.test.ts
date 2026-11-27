import { describe, expect, it } from "vitest";
import { importErrorText } from "./error-text";
import { formatReportDate } from "./format-report-date";
import { parseUploadResponse } from "./parse-upload-response";
import { progressView } from "./progress-view";
import { importStatusView } from "./import-status-view";
import { reportTotals } from "./report-totals";

describe("import page helpers", () => {
  it("reads the upload answer and falls back to a plain sentence", () => {
    expect(parseUploadResponse(200, '{"ok":true,"id":"c1"}')).toEqual({ ok: true, id: "c1" });
    expect(parseUploadResponse(422, '{"ok":false,"error":"This is not an Oakcloud backup file (.oakbackup)."}')).toEqual({
      ok: false,
      error: "This is not an Oakcloud backup file (.oakbackup).",
    });
    expect(parseUploadResponse(500, "<html>")).toEqual({ ok: false, error: "The upload did not finish. Try again." });
  });

  it("shows a failed or unknown status as Failed, never as success", () => {
    expect(importStatusView("DONE")).toEqual({ tone: "green", label: "Done" });
    expect(importStatusView("SOMETHING_NEW")).toEqual({ tone: "red", label: "Failed" });
  });

  it("words the progress line and clamps the percentage", () => {
    expect(progressView({ phase: "migrate", workspace: "Harbourline Logistics", module: "contacts", done: 3, total: 4 })).toEqual({
      label: "Moving the records · Harbourline Logistics · contacts",
      percent: 75,
    });
    expect(progressView(null)).toEqual({ label: "Working", percent: 0 });
    expect(progressView({ done: 9, total: 4 }).percent).toBe(100);
  });

  it("maps stored error codes to sentences", () => {
    expect(importErrorText(null)).toBeNull();
    expect(importErrorText("interrupted")).toContain("interrupted");
    expect(importErrorText("something_else")).toContain("did not finish");
  });

  it("totals the module counts of a report", () => {
    const totals = reportTotals({
      workspaces: [
        { id: "w1", name: "Kopi Lane Holdings", slug: "kopi", modules: [{ module: "contacts", read: 5, written: 4, skipped: 1, warnings: ["x"] }] },
        { id: "w2", name: "Harbourline Logistics", slug: "harbour", modules: [{ module: "tasks", read: 2, written: 2, skipped: 0, warnings: [] }] },
      ],
    } as never);
    expect(totals).toEqual({ read: 7, written: 6, skipped: 1, warnings: 1 });
  });

  it("formats a report date in Singapore time, or keeps text that is not a date", () => {
    expect(formatReportDate("not a date")).toBe("not a date");
    expect(formatReportDate("2026-11-27T00:00:00Z")).toContain("2026");
  });
});
