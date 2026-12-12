import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OverviewData } from "./load-overview-data";
import { SummaryActivityCard } from "./SummaryActivityCard";

describe("SummaryActivityCard", () => {
  it("opens the latest envelope with the company page as the way back", () => {
    const data = { envelopes: { rows: [{ id: "env1", title: "Share transfer", status: "SENT", sentAt: null }] }, audit: [] } as unknown as OverviewData;
    const html = renderToStaticMarkup(<SummaryActivityCard companyId="c1" data={data} />);
    expect(html).toContain('href="/documents/esigning/env1?back=%2Fcompanies%2Fc1"');
  });
});
