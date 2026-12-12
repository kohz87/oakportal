import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SummaryCard } from "./SummaryCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: () => {} }),
}));

const base = { companyName: "Kopi Nusantara Pte Ltd", status: "SENT", signed: 0, total: 2, certificateId: "CERT-0001" };

describe("SummaryCard", () => {
  it("shows 0/2 signed with an empty progress bar", () => {
    const html = renderToStaticMarkup(<SummaryCard {...base} />);
    expect(html).toContain("0/2 signed");
    expect(html).toContain('aria-valuenow="0"');
  });

  it("shows half-way for one of two signed", () => {
    const html = renderToStaticMarkup(<SummaryCard {...base} signed={1} />);
    expect(html).toContain("1/2 signed");
    expect(html).toContain('aria-valuenow="50"');
  });

  it("reads a sent envelope as In progress in amber", () => {
    const html = renderToStaticMarkup(<SummaryCard {...base} />);
    expect(html).toContain("In progress");
    expect(html).toContain("t-amber");
  });

  it("names the company, or says there is none, and shows the certificate ID", () => {
    expect(renderToStaticMarkup(<SummaryCard {...base} />)).toContain("Kopi Nusantara Pte Ltd");
    const adHoc = renderToStaticMarkup(<SummaryCard {...base} companyName={null} />);
    expect(adHoc).toContain("Ad hoc, no company");
    expect(adHoc).toContain("CERT-0001");
    expect(adHoc).toContain("Copy certificate ID");
  });
});
