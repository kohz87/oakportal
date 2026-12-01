import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { markdownTableFits } from "@/lib/markdown/markdown-table-fits";
import type { MdInline } from "@/lib/markdown/markdown-types";
import { ScorePanel } from "../ScorePanel";
import { AskScoreBudgetContext } from "./AskScoreBudgetContext";
import { askScoreTableBudget } from "./ask-score-table-budget";
import { MarkdownTable } from "./MarkdownTable";

// The connected body pulls in server actions and the database client, which a markup test does not need.
vi.mock("./AskScoreConnected", () => ({ AskScoreConnected: () => null }));
vi.mock("./AskScoreClearConfirm", () => ({ AskScoreClearConfirm: () => null }));

const props = { hidden: false, label: "Home", connected: false, path: "/", scoreBaseUrl: null, onMinimise: () => {}, onClose: () => {} };
const t = (s: string): MdInline[] => [{ type: "text", text: s }];
const cells = (...c: string[]) => c.map(t);
const five = cells("Company", "Due", "Open", "Paid", "Total");
const fiveRows = [cells("Kopi Lane", "15 Dec", "S$1,200.00", "S$90.00", "S$1,290.00")];
const panel = () => renderToStaticMarkup(h(ScorePanel, props));

afterEach(() => vi.unstubAllGlobals());

describe("maximise control", () => {
  it("starts restored: Maximise label, no max class", () => {
    const html = panel();
    expect(html).toContain('aria-label="Maximise"');
    expect(html).toContain('class="spanel"');
  });

  it("is not shown when minimised, but stays in the page so the typed question is kept", () => {
    const html = renderToStaticMarkup(h(ScorePanel, { ...props, hidden: true }));
    expect(html).toMatch(/<aside[^>]* hidden=""/);
    expect(html).toContain("Minimise: hide the window and keep your question");
    expect(html).toContain("Close: hide the window and discard what you typed");
    expect(panel()).not.toMatch(/<aside[^>]* hidden/);
  });

  it("comes back maximised from sessionStorage: Restore label, max class", () => {
    vi.stubGlobal("sessionStorage", { getItem: () => "1", setItem: () => {}, removeItem: () => {} });
    const html = panel();
    expect(html).toContain('aria-label="Restore"');
    expect(html).toContain('class="spanel max"');
  });

  it("tolerates storage that throws or is missing", () => {
    const boom = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("sessionStorage", { getItem: boom, setItem: boom, removeItem: boom });
    expect(panel()).toContain('aria-label="Maximise"');
    vi.unstubAllGlobals();
    expect(panel()).toContain('aria-label="Maximise"');
  });
});

describe("table budget by window mode", () => {
  it("is the default when normal or not measured, and the panel width less the reserve when maximised", () => {
    expect(askScoreTableBudget(false, 1300)).toBeUndefined();
    expect(askScoreTableBudget(true, 0)).toBeUndefined();
    expect(askScoreTableBudget(true, 1298)).toBe(1138);
    expect(askScoreTableBudget(true, 1298)).toBeGreaterThan(240);
  });

  it("gives phones no budget: a maximised panel no wider than the normal 400px window keeps the normal rules", () => {
    expect(askScoreTableBudget(true, 375)).toBeUndefined();
    expect(askScoreTableBudget(true, 400)).toBeUndefined();
    expect(askScoreTableBudget(true, 401)).toBe(241);
  });

  it("stacks five wide columns normally and draws a table when maximised; more than ten columns always stack, and six to ten draw when wide", () => {
    expect(markdownTableFits(five, fiveRows)).toBe(false);
    expect(markdownTableFits(five, fiveRows, askScoreTableBudget(true, 1298))).toBe(true);
    expect(markdownTableFits(five, fiveRows, askScoreTableBudget(true, 401))).toBe(false);
    const seven = cells("Company", "Due", "Open", "Paid", "Total", "Status", "Owner");
    const sevenRow = [cells("Kopi", "1", "2", "3", "4", "Open", "Mei")];
    expect(markdownTableFits(seven, sevenRow, 1138)).toBe(true);
    expect(markdownTableFits(seven, sevenRow)).toBe(false);
    const eleven = Array.from({ length: 11 }, (_, i) => t("c" + i));
    expect(markdownTableFits(eleven, [eleven], 1138)).toBe(false);
  });

  it("counts a capitals-only cell wider than the same word in lower case", () => {
    const caps = cells("A", "B", "C");
    expect(markdownTableFits(caps, [cells("WWWWWWWWWWWWWWWWWWWWWWWWWW", "1", "1")], 290)).toBe(false);
    expect(markdownTableFits(caps, [cells("wwwwwwwwwwwwwwwwwwwwwwwwww", "1", "1")], 290)).toBe(true);
  });

  it("MarkdownTable follows the window's budget", () => {
    const draw = (budget?: number) =>
      renderToStaticMarkup(h(AskScoreBudgetContext.Provider, { value: budget }, h(MarkdownTable, { align: [], head: five, rows: fiveRows })));
    expect(draw()).toContain("md-stack");
    expect(draw(1138)).toContain("md-table");
  });
});
