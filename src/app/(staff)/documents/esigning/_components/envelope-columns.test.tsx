import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EnvelopeListRow } from "./envelope-list-row";
import { envelopeColumns } from "./envelope-columns";

vi.mock("./RemindButton", () => ({ RemindButton: () => "<remind></remind>" }));

const base = {
  id: "e1",
  title: "Lantern pack",
  status: "SENT",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  matched: null,
  signatures: { total: 2, signed: 1, heading: "Still to sign", groups: [] },
  lastActivity: {
    date: "3 Dec 26",
    title: "Viewed by Ken Lim · 3 Dec 2026, 10:00",
  },
  nextReminder: "13 Dec 26",
  expiresAt: null,
  stageAt: "Sent 1 Dec 26",
  documents: [],
  action: "view",
  open: null,
};

const columns = envelopeColumns("/documents/esigning");
// The html of one cell of a row; the overrides replace the fields of the base row.
const cell = (
  key: string,
  overrides: Partial<Record<string, unknown>> = {},
) => {
  const column = columns.find((item) => item.key === key)!;
  const value = { ...base, ...overrides } as unknown as EnvelopeListRow;
  return renderToStaticMarkup(<>{column.render?.(value)}</>);
};

describe("envelopeColumns", () => {
  it("has the eleven columns in order, with ten headers and one hidden-label column", () => {
    expect(columns.map((column) => column.key)).toEqual([
      "status",
      "title",
      "companyName",
      "signatures",
      "lastActivity",
      "nextReminder",
      "expiresAt",
      "stageAt",
      "documents",
      "action",
      "open",
    ]);
    expect(
      columns.map((column) => column.label).filter((label) => label !== ""),
    ).toHaveLength(10);
  });

  it("has no second line in any column", () => {
    expect(columns.some((column) => column.sub !== undefined)).toBe(false);
  });

  it("sorts only on the status, name, company, last activity, expiry and sent or completed columns", () => {
    expect(
      columns
        .filter((column) => column.sortable === true)
        .map((column) => column.key),
    ).toEqual([
      "status",
      "title",
      "companyName",
      "lastActivity",
      "expiresAt",
      "stageAt",
    ]);
  });

  it("puts a search match only in the name's hover text", () => {
    const html = cell("title", { matched: "Matched recipient: Mei Ling Tan" });
    expect(html).toContain(
      'title="Lantern pack\nMatched recipient: Mei Ling Tan"',
    );
    expect(html).not.toContain(">Matched recipient");
  });

  it("marks a soon expiry with an icon and the words due soon", () => {
    const html = cell("expiresAt", {
      expiresAt: { text: "15 Dec 26", soon: true },
    });
    expect(html).toContain("due soon");
    expect(html).toContain("<svg");
  });

  it("shows a dash for an empty date", () => {
    const none = '<span class="esg-none">-</span>';
    expect(cell("expiresAt")).toBe(none);
    expect(cell("stageAt", { stageAt: null })).toBe(none);
    expect(cell("nextReminder", { nextReminder: null })).toBe(none);
    expect(cell("lastActivity", { lastActivity: null })).toBe(none);
  });
});
