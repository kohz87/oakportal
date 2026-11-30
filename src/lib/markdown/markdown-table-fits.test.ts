import { describe, expect, it } from "vitest";
import { markdownTableFits } from "./markdown-table-fits";
import type { MdInline } from "./markdown-types";

const t = (s: string): MdInline[] => [{ type: "text", text: s }];
const row = (...cells: string[]) => cells.map(t);

describe("markdownTableFits", () => {
  it("keeps a three-column table of a name, an amount and a date side by side", () => {
    expect(markdownTableFits(row("Company", "Outstanding", "Due"), [row("Tiong Bahru Bakes Pte Ltd", "S$1,200.00", "15 Dec")])).toBe(true);
  });

  it("keeps five short columns, and stacks six columns however short in the normal window", () => {
    expect(markdownTableFits(row("Co", "Due", "Open", "Paid", "Sum"), [row("Kopi", "15 Dec", "30", "90", "120")])).toBe(true);
    expect(markdownTableFits(row("a", "b", "c", "d", "e", "f"), [row("1", "2", "3", "4", "5", "6")])).toBe(false);
  });

  it("stacks five columns of amounts and headers like Outstanding, which do not fit in 330px", () => {
    expect(markdownTableFits(row("Company", "Outstanding", "Due", "Status", "Amount"), [row("Kopi Lane", "S$1,200.00", "15 Dec", "Overdue", "S$3,400.50")])).toBe(false);
  });

  it("stacks a table with one unbreakable word that is too long, but lets long links and code wrap", () => {
    expect(markdownTableFits(row("a", "b"), [row("x".repeat(60), "2")])).toBe(false);
    const url: MdInline[] = [{ type: "link", href: "https://a.test/", children: t("https://score.example.test/very/long/path/abcdefghijklmnopqrstuvwxyz0123456789") }];
    expect(markdownTableFits(row("Link", "Note"), [[url, [{ type: "code", text: "INV-2026-000123456789-ABCDEFGH" }]]])).toBe(true);
  });

  it("copes with short rows", () => {
    expect(markdownTableFits(row("a", "b"), [[t("1")]])).toBe(true);
  });
});
