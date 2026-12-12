import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tableScrollWidth } from "@/components/ui/scroll-width";

const hidden = vi.hoisted(() => ({ keys: [] as string[], tableId: "", required: 0 }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/documents/esigning",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("./RemindButton", () => ({ RemindButton: ({ title }: { title: string }) => <button type="button">Remind {title}</button> }));
vi.mock("@/components/ui", async (original) => {
  const ui = await original<typeof import("@/components/ui")>();
  return {
    ...ui,
    useColumnVisibility: (id: string, options: { key: string; required?: boolean }[]) => {
      hidden.tableId = id;
      hidden.required = options.filter((option) => option.required).length;
      return [options.map((option) => option.key).filter((key) => !hidden.keys.includes(key)), () => {}];
    },
  };
});

import { EsigningCards } from "./EsigningCards";
import { COLUMN_WIDTHS, EsigningQueueTable } from "./EsigningQueueTable";
import type { EnvelopeListRow } from "./envelope-list-row";

const row = (changes: Partial<EnvelopeListRow> = {}): EnvelopeListRow => ({
  id: "e1", title: "Lantern pack", status: "DRAFT", companyId: null, companyName: null, documentCount: 1, signerCount: 0, signedCount: 0,
  sentAt: null, createdAt: new Date("2026-12-01T00:00:00Z"), matched: null, completedAt: null, followUp: null, identity: "Ref E1 · 1 document",
  signatures: { total: 0, signed: 0, heading: "No signers yet", groups: [] }, lastActivity: null, nextReminder: null, expiresAt: null,
  stageAt: null, documents: [], opensWizard: true, action: "continue", open: null, ...changes,
});

const listHref = "/documents/esigning?tab=draft";
const empty = { title: "None", hint: "", filtered: false, clearLabel: "" };
const DRAFT_HREF = 'href="/documents/esigning/new?envelope=e1&amp;back=%2Fdocuments%2Fesigning%3Ftab%3Ddraft"';

beforeEach(() => {
  hidden.keys = [];
});

describe("the e-signing list's table and cards", () => {
  const table = (rows: EnvelopeListRow[]) =>
    renderToStaticMarkup(
      <EsigningQueueTable rows={rows} search={null} views={null} empty={empty} emptyAction={null} listHref={listHref} sort={{ current: undefined, baseHref: "/documents/esigning", presorted: true }} />,
    );
  const cards = (rows: EnvelopeListRow[]) => renderToStaticMarkup(<EsigningCards rows={rows} empty={empty} emptyAction={null} listHref={listHref} />);

  it("say what a search matched: in the name's hover text in the table, on its own line in the cards", () => {
    const rows = [row({ matched: "Matched recipient: Mei Ling Tan" })];
    expect(table(rows)).toContain('title="Lantern pack\nMatched recipient: Mei Ling Tan"');
    expect(table(rows)).not.toContain(">Matched recipient");
    expect(cards(rows)).toContain(">Matched recipient: Mei Ling Tan<");
  });

  it("put no second line in any table cell, and no reference or document count", () => {
    const html = table([row({ matched: "Matched recipient: Mei Ling Tan" })]);
    expect(html).not.toContain("cell-stack");
    expect(html).not.toContain("Ref E1");
  });

  it("show the same pill, signature count, stage date and button", () => {
    const rows = [
      row({ status: "SENT", action: "remind", stageAt: "Sent 3 Dec 26", signatures: { total: 2, signed: 1, heading: "Still to sign", groups: [] } }),
    ];
    for (const html of [table(rows), cards(rows)]) {
      expect(html).toContain("In progress");
      expect(html).not.toContain(">Sent</span>");
      expect(html).toContain("1/2 signed");
      expect(html).toContain("Sent 3 Dec 26");
      expect(html).toContain("Remind Lantern pack");
    }
  });

  it("open a draft in the wizard from the row, the card's title and Continue", () => {
    for (const html of [table([row()]), cards([row()])]) {
      expect(html).toContain(DRAFT_HREF);
      expect(html).toContain('aria-label="Continue Lantern pack"');
      expect(html).not.toContain("/documents/esigning/e1?");
    }
    expect(table([row()])).toMatch(/<a class="row-link" href="[^"]+"><span[^>]*>Lantern pack/);
  });

  it("send a reader's draft to the envelope page from the row, the card's title and View", () => {
    const rows = [row({ opensWizard: false, action: "view", lastActivity: { date: "3 Dec 26", title: "Created" } })];
    for (const html of [table(rows), cards(rows)]) {
      expect(html).not.toContain("/documents/esigning/new");
      expect(html).toMatch(/<a class="btn sm" aria-label="View Lantern pack" href="\/documents\/esigning\/e1\?back=/);
    }
    expect(table(rows)).toMatch(/<a class="row-link" href="\/documents\/esigning\/e1\?back=/);
    expect(cards(rows)).toMatch(/<a class="esg-card-title" href="\/documents\/esigning\/e1\?back=/);
  });

  it("make the due-soon date and the card's last activity links to the row's address, so clicking them opens it", () => {
    const rows = [row({ expiresAt: { text: "15 Dec 26", soon: true }, lastActivity: { date: "3 Dec 26", title: "Created" } })];
    expect(table(rows)).toContain('title="Expires soon: 15 Dec 26" href="/documents/esigning/new?envelope=e1&amp;back=');
    expect(cards(rows)).toContain('title="Created" href="/documents/esigning/new?envelope=e1&amp;back=');
  });

  it("keep the row a link when the Envelope column is hidden", () => {
    hidden.keys = ["title"];
    const html = table([row()]);
    expect(html).toMatch(/<a class="row-link" href="\/documents\/esigning\/new[^"]+"><span class="sr-only">Open Lantern pack/);
    expect(html).not.toContain(">Envelope<");
  });

  it("can hide every column, Envelope and Action included", () => {
    table([row()]);
    expect(hidden.required).toBe(0);
    hidden.keys = ["action"];
    expect(table([row()])).not.toContain("Continue Lantern pack");
  });

  it("need no more room than a 1366 px screen gives the card, so it shows the table and not cards", () => {
    const keys = Object.keys(COLUMN_WIDTHS).filter((key) => key !== "open");
    // 1366 less the page padding (130 + 84), the card padding (44) and a scrollbar (17).
    expect(tableScrollWidth(keys, COLUMN_WIDTHS, false) ?? 0).toBeLessThanOrEqual(1091);
  });

  it("keep the Sent/Completed date inside its cell as cards: wide enough columns, and a whole row on a phone", () => {
    const css = readFileSync("src/styles/esigning.css", "utf8");
    expect(css).toContain(".esg-list .t-scroll[data-cards] table.t tr { grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); }");
    // The phone layout of data.css runs up to 640px.
    expect(css).toContain('@media (max-width: 640px) { .esg-list table.t td[data-l="Sent/Completed"] { grid-column: 1 / -1; } }');
  });

  it("save the column choice under a new table id, so an old choice cannot hide the new columns", () => {
    table([row()]);
    expect(hidden.tableId).toBe("esigning-list");
  });

  it("use one font size and weight in every cell, its link, button and pill included", () => {
    expect(readFileSync("src/styles/esigning.css", "utf8")).toContain(
      ".esg-list table.t td, .esg-list table.t td a.row-link, .esg-list table.t td .btn, .esg-list table.t td .pill { font-size: 14px; font-weight: 400; }",
    );
    // A plain link is weight 500 in this app, so the cell links take the cell's weight.
    expect(readFileSync("src/styles/esigning.css", "utf8")).toContain(".esg-cell-link, .esg-cell-link:hover { color: inherit; font-weight: inherit;");
  });
});
