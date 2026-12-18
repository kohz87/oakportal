import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SsicTable } from "./SsicTable";

vi.mock("../actions/archive-ssic-action", () => ({ archiveSsicAction: vi.fn() }));
vi.mock("../actions/restore-ssic-action", () => ({ restoreSsicAction: vi.fn() }));
vi.mock("../actions/save-ssic-action", () => ({ saveSsicAction: vi.fn() }));

const rows = [{ id: "s1", code: "62011", description: "Software development", archived: false }];

describe("SsicTable", () => {
  it("shows each code and its description", () => {
    const html = renderToStaticMarkup(<SsicTable rows={rows} archivedView={false} />);
    expect(html).toContain("62011");
    expect(html).toContain("Software development");
    expect(html).toContain("Archive 62011");
  });

  it("shows Restore, not Archive, in the archived view", () => {
    const html = renderToStaticMarkup(<SsicTable rows={[{ ...rows[0]!, archived: true }]} archivedView />);
    expect(html).toContain("Restore 62011");
    expect(html).not.toContain("Archive 62011");
  });

  it("shows the empty text when there are no rows", () => {
    const html = renderToStaticMarkup(<SsicTable rows={[]} archivedView={false} emptyText="No SSIC codes yet" />);
    expect(html).toContain("No SSIC codes yet");
  });
});
