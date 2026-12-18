import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SsicImportForm } from "./SsicImportForm";

// The shared form hook is replaced so a test can hand the form a returned result.
const mocks = vi.hoisted(() => ({ state: null as unknown, pending: false }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({ state: mocks.state, pending: mocks.pending, blocked: mocks.pending, formProps: {} }),
}));
vi.mock("../actions/import-ssic-csv-action", () => ({ importSsicCsvAction: vi.fn() }));

afterEach(() => {
  mocks.state = null;
  mocks.pending = false;
});

describe("SsicImportForm", () => {
  it("offers a CSV file box with the two-column help", () => {
    const html = renderToStaticMarkup(<SsicImportForm onDone={() => {}} />);
    expect(html).toContain('type="file"');
    expect(html).toContain('name="file"');
    expect(html).toContain("Two columns: code and description.");
    expect(html).toContain(">Import<");
  });

  it("says Importing while the file is being sent", () => {
    mocks.pending = true;
    expect(renderToStaticMarkup(<SsicImportForm onDone={() => {}} />)).toContain("Importing…");
  });

  it("shows the result line with the skipped count from a returned result", () => {
    mocks.state = { ok: true, added: 2, updated: 0, restored: 1, unchanged: 1200, skipped: 12 };
    const html = renderToStaticMarkup(<SsicImportForm onDone={() => {}} />);
    expect(html).toContain('role="status"');
    expect(html).toContain("2 added");
    expect(html).toContain("1,200 unchanged");
    expect(html).toContain("12 skipped");
    expect(html).toContain("Done");
  });

  it("shows the refusal for an empty or oversized file", () => {
    mocks.state = { ok: false, error: "No rows with a 5-digit code were found.", fieldErrors: { file: ["No rows with a 5-digit code were found."] } };
    const html = renderToStaticMarkup(<SsicImportForm onDone={() => {}} />);
    expect(html).toContain("No rows with a 5-digit code were found.");
    expect(html).toContain('role="alert"');
  });
});
