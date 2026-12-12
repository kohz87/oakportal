import { readFileSync } from "node:fs";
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

  it("puts the count beside the bar and the certificate ID after them, with a quiet Copy", () => {
    const html = renderToStaticMarkup(<SummaryCard {...base} />);
    expect(html).toMatch(/<div class="esg-progress"><p class="esg-count">0\/2 signed<\/p><div class="bar"/);
    expect(html.indexOf("CERT-0001")).toBeGreaterThan(html.indexOf("esg-progress"));
    expect(html).toContain('<button class="btn g sm" aria-label="Copy certificate ID"');
  });

  it("keeps the company and status on one line on a phone", () => {
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    expect(css).toContain(".esg-summary .card-h { flex-wrap: nowrap;");
    expect(css).toContain(".esg-summary .card-h > .pill { flex: none; }");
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
