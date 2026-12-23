import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/request-missing-action", () => ({ requestMissingAction: vi.fn() }));

const { BatchResultCard } = await import("./BatchResultCard");

const row = { itemId: "i", documentId: "d", templateId: "t", title: "ZZ Letter", companyId: "c", companyName: "ZZ Co", templateName: "ZZ Tpl", status: "GENERATING" as const, message: "", missing: [], revision: 1 };
const card = (more: Partial<Parameters<typeof BatchResultCard>[0]>) => renderToStaticMarkup(<BatchResultCard rows={[row]} slow={false} finished={false} onRetry={() => undefined} {...more} />);

describe("BatchResultCard", () => {
  it("a draft that waits for its turn says Waiting, not Draft", () => {
    const html = card({ rows: [row, { ...row, itemId: "j", status: "NOT_STARTED" }] });
    expect(html).toContain(">Waiting<");
    expect(html).not.toContain(">Draft<");
  });
  it("says nothing extra before the time limit", () => expect(card({})).not.toContain("taking longer than usual"));
  it("past the time limit, says so and links to Generated documents", () => {
    const html = card({ slow: true });
    for (const text of ["This is taking longer than usual", "It may still finish", 'href="/documents/generated"', 'target="_blank"', "Keep this tab open until it finishes."]) expect(html).toContain(text);
  });
  it("offers a draft that failed again, by name, once the others are done", () => {
    const rows = [{ ...row, status: "FAILED" as const, message: "Something changed." }, { ...row, itemId: "j", status: "GENERATED" as const }];
    expect(card({ rows })).not.toContain("Read again and make it");
    const html = card({ rows, finished: true });
    expect(html.match(/Read again and make it/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Read again and make ZZ Letter"');
    expect(html).toContain("1 generated, 1 failed");
  });
});
