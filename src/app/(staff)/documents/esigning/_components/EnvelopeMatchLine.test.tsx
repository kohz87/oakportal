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
      expect(html).toMatch(/<a class="btn sm esg-act" aria-label="View Lantern pack" href="\/documents\/esigning\/e1\?back=/);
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

  it("make one compact card per envelope on a phone, with no labels and no empty cells", () => {
    const css = readFileSync("src/styles/esigning.css", "utf8");
    const phone = css.slice(css.indexOf("@media (max-width: 640px) {\n  .esg-list"));
    // Rows of the body only: the "Sort by" header row keeps its own spacing.
    expect(phone).toContain(".esg-list table.t tbody tr { grid-template-columns: minmax(0, 1fr) auto auto;");
    expect(phone).toContain(".esg-list table.t td[colspan] { display: block; text-align: center; }");
    expect(css).toContain(".esg-list table.t td[colspan] { grid-column: 1 / -1; }");
    expect(phone).toContain('grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: "title title status" "company company soon" "progress stage stage" "docs action action";');
    expect(phone).toContain(".esg-list table.t td::before { content: none; }");
    expect(phone).toContain('.esg-list table.t td:has(> .esg-none), .esg-list table.t td[data-l="Last activity"], .esg-list table.t td[data-l="Next reminder"], .esg-list table.t td[data-l="Expiry date"]:not(:has(.esg-soon)) { display: none; }');
    expect(phone).toContain('.esg-list table.t tbody tr:not(:has(.esg-soon)) td[data-l="Company"] { grid-column: 1 / -1; }');
    // Each grid area is keyed to a column label, so a renamed column would fall out of the card.
    for (const label of ["Envelope", "Status", "Company", "Signatures", "Sent/Completed", "Expiry date", "Documents", "Action"]) {
      expect(phone).toContain('td[data-l="' + label + '"]');
      expect(table([row()])).toContain('data-l="' + label + '"');
    }
  });

  it("keep labelled cards with several cells to a row on a tablet and a narrow desktop, without empty cells", () => {
    const css = readFileSync("src/styles/esigning.css", "utf8");
    expect(css).toContain(".esg-list .t-scroll[data-cards] table.t tr { grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); }");
    expect(css).toContain("@media (min-width: 641px) and (max-width: 900px) {\n  .esg-list table.t tr { grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); }");
    expect(css).toContain(".esg-list .t-scroll[data-cards] table.t td:has(> .esg-none) { display: none; }");
  });

  it("give Envelope then Company the width, hold the buttons to one width and keep Next reminder clear", () => {
    expect(COLUMN_WIDTHS.documents).toBe("4.75rem");
    const css = readFileSync("src/styles/esigning.css", "utf8");
    expect(css).toContain(".btn.esg-act { min-width: 4.625rem; justify-content: center; }");
    expect(css).toContain('table.t td[data-l="Next reminder"] { padding-left: 10px; }');
    expect(table([row()])).toContain('class="btn sm esg-act"');
  });

  it("widen both names at 1440 px, Envelope the more", () => {
    // The table is 1164px there. A fixed column takes its minimum or its content, and "Completed 13 Dec 26" needs 146px.
    const px = (key: keyof typeof COLUMN_WIDTHS) => Number.parseFloat(String(COLUMN_WIDTHS[key])) * 16;
    const fixed = (["status", "signatures", "lastActivity", "nextReminder", "expiresAt", "documents", "action"] as const).reduce((sum, key) => sum + px(key), Math.max(px("stageAt"), 146));
    // As Chrome lays it out: each name starts at its heading (70px), then they share the rest by how far each is from its percentage.
    const share = COLUMN_WIDTHS.title / (COLUMN_WIDTHS.title + COLUMN_WIDTHS.companyName);
    const [titleWants, companyWants] = [share * 1164 - 70, (1 - share) * 1164 - 70];
    const extra = 1164 - fixed - 140;
    const title = 70 + (extra * titleWants) / (titleWants + companyWants);
    const company = 70 + (extra * companyWants) / (titleWants + companyWants);
    // They were 171px and 142px on the screen the owner reviewed.
    expect(title).toBeGreaterThanOrEqual(171 + 20);
    expect(company).toBeGreaterThanOrEqual(142 + 10);
    expect(title - 171).toBeGreaterThan(company - 142);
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
