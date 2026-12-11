import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/documents/esigning",
  useSearchParams: () => new URLSearchParams(),
}));

import { EsigningCards } from "./EsigningCards";
import { EsigningQueueTable } from "./EsigningQueueTable";
import type { EnvelopeListRow } from "./envelope-list-row";

const row = (matched: string | null): EnvelopeListRow => ({ id: "e1", title: "Lantern pack", status: "DRAFT", companyId: null, companyName: null, documentCount: 1, signerCount: 0, signedCount: 0, sentAt: null, createdAt: new Date("2026-12-01T00:00:00Z"), matched, sentText: "Not sent", createdText: "1 Dec" });

describe("EnvelopeMatchLine on the e-signing list", () => {
  const empty = { title: "None", hint: "", filtered: false, clearLabel: "" };

  it("shows the matched line in the cards view", () => {
    const html = renderToStaticMarkup(<EsigningCards rows={[row("Matched: recipient Mei Ling Tan")]} empty={empty} emptyAction={null} />);
    expect(html).toContain("Matched: recipient Mei Ling Tan");
  });

  it("shows the matched line in the table view", () => {
    const html = renderToStaticMarkup(
      <EsigningQueueTable
        rows={[row("Matched: recipient Mei Ling Tan")]}
        search={null}
        views={null}
        empty={empty}
        emptyAction={null}
        sort={{ current: undefined, baseHref: "/documents/esigning", presorted: true }}
      />,
    );
    expect(html).toContain("Matched: recipient Mei Ling Tan");
  });

  it("shows no matched line when the search matched the title", () => {
    const cards = renderToStaticMarkup(<EsigningCards rows={[row(null)]} empty={empty} emptyAction={null} />);
    const table = renderToStaticMarkup(
      <EsigningQueueTable
        rows={[row(null)]}
        search={null}
        views={null}
        empty={empty}
        emptyAction={null}
        sort={{ current: undefined, baseHref: "/documents/esigning", presorted: true }}
      />,
    );
    expect(cards).not.toContain("Matched:");
    expect(table).not.toContain("Matched:");
  });
});
