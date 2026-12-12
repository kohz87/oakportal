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

const row = (matched: string | null): EnvelopeListRow => ({ id: "e1", title: "Lantern pack", status: "DRAFT", companyId: null, companyName: null, documentCount: 1, signerCount: 0, signedCount: 0, sentAt: null, createdAt: new Date("2026-12-01T00:00:00Z"), matched, completedAt: null, followUp: null, sentText: "Not sent", createdText: "1 Dec", identity: "Ref E1 · 1 document", followUpLines: [], completedText: null });

describe("EnvelopeMatchLine on the e-signing list", () => {
  const list = { tab: "all" as const, listHref: "/documents/esigning", canEdit: true };
  const empty = { title: "None", hint: "", filtered: false, clearLabel: "" };

  it("shows the matched line in the cards view", () => {
    const html = renderToStaticMarkup(<EsigningCards rows={[row("Matched recipient: Mei Ling Tan")]} empty={empty} emptyAction={null} {...list} />);
    expect(html).toContain("Matched recipient: Mei Ling Tan");
  });

  it("shows the matched line in the table view", () => {
    const html = renderToStaticMarkup(
      <EsigningQueueTable
        rows={[row("Matched recipient: Mei Ling Tan")]}
        search={null}
        views={null}
        empty={empty}
        emptyAction={null}
        {...list}
        sort={{ current: undefined, baseHref: "/documents/esigning", presorted: true }}
      />,
    );
    expect(html).toContain("Matched recipient: Mei Ling Tan");
  });

  it("draws the follow-up lines, and Completed on for the Completed tab", () => {
    const rows = [{ ...row(null), followUpLines: ["Next: Ken Lim (opened)", "Sent 2 days ago"], completedText: "5 Dec 2026", completedAt: new Date("2026-12-05T02:00:00Z") }];
    const done = { ...list, tab: "done" as const };
    const table = renderToStaticMarkup(
      <EsigningQueueTable rows={rows} search={null} views={null} empty={empty} emptyAction={null} sort={{ current: undefined, baseHref: "/x", presorted: true }} {...done} />,
    );
    const cards = renderToStaticMarkup(<EsigningCards rows={rows} empty={empty} emptyAction={null} {...done} />);
    for (const html of [table, cards]) {
      expect(html).toContain("Next: Ken Lim (opened)");
      expect(html).toContain("Sent 2 days ago");
      expect(html).toContain("Completed on");
      expect(html).toContain("5 Dec 2026");
    }
  });

  it("shows no matched line when the search matched the title", () => {
    const cards = renderToStaticMarkup(<EsigningCards rows={[row(null)]} empty={empty} emptyAction={null} {...list} />);
    const table = renderToStaticMarkup(
      <EsigningQueueTable
        rows={[row(null)]}
        search={null}
        views={null}
        empty={empty}
        emptyAction={null}
        {...list}
        sort={{ current: undefined, baseHref: "/documents/esigning", presorted: true }}
      />,
    );
    expect(cards).not.toContain("Matched ");
    expect(table).not.toContain("Matched ");
  });

  it("links the title with the way back, and offers Resume on the Drafts tab only to an editor", () => {
    const draft = { ...list, tab: "draft" as const, listHref: "/documents/esigning?tab=draft" };
    const table = renderToStaticMarkup(
      <EsigningQueueTable rows={[row(null)]} search={null} views={null} empty={empty} emptyAction={null} sort={{ current: undefined, baseHref: "/x", presorted: true }} {...draft} />,
    );
    const cards = renderToStaticMarkup(<EsigningCards rows={[row(null)]} empty={empty} emptyAction={null} {...draft} />);
    for (const html of [table, cards]) {
      expect(html).toContain('href="/documents/esigning/e1?back=%2Fdocuments%2Fesigning%3Ftab%3Ddraft"');
      expect(html).toContain('aria-label="Resume Lantern pack"');
      expect(html).toContain("Ref E1 · 1 document");
    }
    expect(table).toMatch(/<a class="row-link" href="[^"]+"><b>Lantern pack/);
    const reader = renderToStaticMarkup(<EsigningCards rows={[row(null)]} empty={empty} emptyAction={null} {...draft} canEdit={false} />);
    expect(reader).not.toContain("Resume");
  });
});
