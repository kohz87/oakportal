import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatRelativeDate } from "@/lib/time/format";
import { GeneratedTable } from "./GeneratedTable";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/generated",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
}));
vi.mock("@/components/ui/use-column-visibility", () => ({
  useColumnVisibility: () => [["title", "companyName", "status", "createdByName", "updatedAt", "templateName", "signedAt"], () => {}],
}));

const finalizedAt = new Date("2020-03-03T04:00:00Z");
const row = {
  id: "g1",
  title: "Engagement letter",
  status: "FINALIZED",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  templateName: "Engagement",
  createdByName: "Mei Ling Tan",
  finalizedAt,
  signedAt: null,
  updatedAt: new Date("2020-01-01T04:00:00Z"),
};

function render(rowOverride: Record<string, unknown>, canCreate = true) {
  return renderToStaticMarkup(
    <GeneratedTable rows={[{ ...row, ...rowOverride } as never]} sort={{ baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" canCreate={canCreate} />,
  );
}

describe("the generated documents table's signed-on column", () => {
  it("shows a dash, not the finalised date, for a document nobody has signed", () => {
    const html = render({ signedAt: null });
    expect(html).not.toContain(formatRelativeDate(finalizedAt));
    expect(html).toContain("—");
  });

  it("shows when the document was signed", () => {
    const signedAt = new Date("2020-04-09T04:00:00Z");
    const html = render({ signedAt });
    expect(html).toContain(formatRelativeDate(signedAt));
    expect(html).not.toContain(formatRelativeDate(finalizedAt));
  });
});

describe("the generated documents table's tick boxes", () => {
  it("has a box for each document and one for the whole page", () => {
    const html = render({});
    expect(html).toContain('aria-label="Select Engagement letter"');
    expect(html).toContain("Select all 1 on this page");
  });
});

describe("the letter of a cancelled agreement", () => {
  it("stands as archived whatever its own status, and says why", () => {
    const html = render({ status: "DRAFT", isCancelledLetter: true });
    for (const said of ["Archived", "Its agreement was cancelled", "View"]) expect(html).toContain(said);
    for (const not of [">Draft<", "Continue"]) expect(html).not.toContain(not);
  });
});

describe("what a row of the list opens", () => {
  it("a generation that has made nothing yet, where it was left; it has a tick box, and can be thrown away", () => {
    const html = render({ id: "d1", status: "DRAFT", step: 2 });
    expect(html).toContain('href="/documents/generate?draft=d1"');
    expect(html).toContain("Not generated yet, step 2 of 3");
    expect(html).toContain('aria-label="Select Engagement letter"');
    expect(html).toContain('aria-label="More for Engagement letter"');
  });
  it("a made draft, at the last step; a finalised or archived document, on its own page", () => {
    expect(render({ status: "DRAFT" })).toContain('href="/documents/generate?document=g1"');
    for (const status of ["FINALIZED", "ARCHIVED"]) expect(render({ status })).toContain('href="/documents/generated/g1"');
    expect(render({ status: "DRAFT" })).not.toContain("Discard");
  });
});

// GF4: Discard stood under an empty heading, looked unlike the e-signing list's buttons, and the drafts had no tick box.
describe("the button of a row", () => {
  it.each([
    // GH12: a batch that has made nothing yet had Discard here, and no way to go on with it to be seen.
    ["Continue", { id: "d1", status: "DRAFT", step: 2, documentCount: 4 }],
    ["Continue", { status: "DRAFT" }],
    ["View", { status: "FINALIZED" }],
    ["View", { status: "ARCHIVED" }],
  ])("is %s for %o, under the heading Action, in the look of the e-signing list", (text, over) => {
    const html = render(over);
    expect(html).toMatch(/<th[^>]*data-col="action"[^>]*>Action<\/th>/);
    const cell = html.split('data-col="action"').at(-1)!;
    expect(cell).toMatch(/class="(btn sm esg-act|[^"]*\bsm\b[^"]*\besg-act\b[^"]*)"/);
    expect(cell).toContain(">" + text + "<");
  });
  it("keeps Discard of an unfinished draft in the menu beside it, closed, and gives no menu to any other row", () => {
    const html = render({ id: "d1", status: "DRAFT", step: 2 });
    expect(html).not.toContain("Discard");
    expect(html).toContain('aria-label="More for Engagement letter"');
    for (const status of ["DRAFT", "FINALIZED", "ARCHIVED"]) expect(render({ status })).not.toContain("More for");
    // Only who may make documents may throw one away (delete-wizard-draft.ts).
    expect(render({ id: "d1", status: "DRAFT", step: 2 }, false)).not.toContain("More for");
  });
  it("offers to show the documents of an unfinished batch in place, and not of a single one, which its columns name", () => {
    expect(render({ id: "d1", status: "DRAFT", step: 2, documentCount: 4 })).toMatch(/<button type="button" class="live-link">Show 4 documents<span class="sr-only"> of Engagement letter<\/span>/);
    expect(render({ id: "d1", status: "DRAFT", step: 2, documentCount: 1 })).not.toContain("Show ");
    expect(render({ status: "DRAFT" })).not.toContain("Show ");
  });
  it("counts drafts in Select all", () => {
    expect(render({ id: "d1", status: "DRAFT", step: 1 })).toContain("Select all 1 on this page");
  });
});

describe("the generated documents table's order", () => {
  it("keeps the order of the rows it is given: the page sorted the whole list before cutting it", () => {
    const html = renderToStaticMarkup(
      <GeneratedTable rows={[{ ...row, id: "g2", title: "Zeta letter" }, { ...row, id: "g3", title: "Alpha letter" }] as never} sort={{ current: { key: "title", dir: "desc" }, baseHref: "/documents/generated", presorted: true }} toolbar={null} statusFilter="all" searchText="" />,
    );
    expect(html.indexOf("Zeta letter")).toBeLessThan(html.indexOf("Alpha letter"));
  });
});
