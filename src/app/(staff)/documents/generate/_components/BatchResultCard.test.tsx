import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/request-missing-action", () => ({ requestMissingAction: vi.fn() }));

const { BatchResultCard } = await import("./BatchResultCard");

const row = { itemId: "i", documentId: "d", templateId: "t", title: "ZZ Letter", companyId: "c", companyName: "ZZ Co", templateName: "ZZ Tpl", status: "GENERATING" as const, message: "", missing: [], revision: 1 };
const card = (more: Partial<Parameters<typeof BatchResultCard>[0]>) => renderToStaticMarkup(<BatchResultCard rows={[row]} slow={false} finished={false} onRetry={() => undefined} onRenew={async () => "done"} envelopes={null} {...more} />);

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

  it("offers the template as it is now in the line of a draft whose old text can't be printed, in place of the same try again", () => {
    const html = card({ rows: [{ ...row, status: "FAILED", message: "ZZ why", templateNow: 3 }], finished: true });
    expect(html).toContain('aria-label="Use the template as it is now for ZZ Letter"');
    expect(html).not.toContain("Read again and make it");
  });

  const envelopes = { rows: {}, busy: false, make: () => undefined, aiOn: false };
  const made = [{ ...row, status: "GENERATED" as const }, { ...row, itemId: "j", documentId: "e", companyId: "c2", companyName: "ZZ Two", title: "ZZ Second", status: "GENERATED" as const }];
  it("has one main button: the envelope, or the drafts for somebody who may not make any", () => {
    const main = (html: string) => [...html.matchAll(/class="btn p[^"]*"[^>]*>([^<]*)/g)].map(([, text]) => text);
    expect(main(card({ rows: made.slice(0, 1), finished: true, envelopes }))).toEqual(["Create envelope in e-signing"]);
    expect(main(card({ rows: made, finished: true, envelopes }))).toEqual(["Create 2 envelopes in e-signing"]);
    expect(main(card({ rows: made, finished: true }))).toEqual(["Open generated documents"]);
    expect(card({ rows: made, finished: true })).not.toMatch(/envelope|signing/i);
    expect(main(card({ rows: made, finished: false, envelopes }))).toEqual([]);
  });
  it("lists each company with its documents, and says of one what was not opened or is blank", () => {
    const html = card({ rows: [made[0]!, { ...made[1]!, missing: [{ key: "bank.name", label: "Bank" }], message: "Bank is missing." }], finished: true, envelopes, unopened: ["c|t"] });
    expect([html.indexOf(">ZZ Co<"), html.indexOf(">ZZ Letter<"), html.indexOf(">ZZ Two<"), html.indexOf(">ZZ Second<")].every((at, index, all) => at > 0 && (index === 0 || at > all[index - 1]!))).toBe(true);
    expect(html).toContain("ZZ Tpl · Not opened yet.");
    expect(html.match(/Not opened yet/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Fill in ZZ Second (opens in a new tab)"');
  });
  it("leads to the envelope of a company, at the step that needs somebody", () => {
    const ready = { status: "ready" as const, message: "", envelopeId: "env1", stop: null, seal: null };
    const html = card({ rows: made, finished: true, envelopes: { ...envelopes, rows: { c: ready } } });
    expect(html).toContain('href="/documents/esigning/new?envelope=env1&amp;check=1"');
    expect(html).toContain("Create 1 envelope in e-signing");
  });
  it("says before the press that the documents are finalised and nothing is sent, and no more once every envelope is there", () => {
    const line = "finalises the documents; nothing is sent.";
    const before = card({ rows: made, finished: true, envelopes });
    expect(before).toContain("2 documents. Creating the envelopes " + line);
    // Above the button on a narrow screen, beside it on a wide one.
    expect(before.indexOf(line)).toBeLessThan(before.indexOf("Create 2 envelopes"));
    expect(card({ rows: made.slice(0, 1), finished: true, envelopes })).toContain("1 document. Creating the envelope " + line);
    const ready = { status: "ready" as const, message: "", envelopeId: "env1", stop: null, seal: null };
    for (const html of [card({ rows: made, finished: true }), card({ rows: made, finished: false, envelopes }), card({ rows: made, finished: true, envelopes: { ...envelopes, rows: { c: ready, c2: ready } } })]) expect(html).not.toContain(line);
  });
  it("calls an envelope ready only when there is nothing to know about it", () => {
    const title = (message: string) => card({ rows: made.slice(0, 1), finished: true, envelopes: { ...envelopes, rows: { c: { status: "ready", message, envelopeId: "env1", stop: null, seal: null } } } });
    expect(title("")).toContain("Envelope ready in e-signing");
    const voided = title("This envelope is not a draft any more. Its status is: Voided.");
    expect(voided).not.toContain("Envelope ready");
    expect(voided).toContain("Its status is: Voided.");
  });
  it("says that text goes to the AI connector only where one is set up", () => {
    expect(card({ rows: made, finished: true, envelopes })).not.toContain("AI connector");
    expect(card({ rows: made, finished: true, envelopes: { ...envelopes, aiOn: true } })).toContain("AI connector");
  });
  it("makes no envelope for a company with a document that failed", () => {
    const html = card({ rows: [{ ...made[0]!, status: "FAILED", message: "ZZ why" }], finished: true, envelopes });
    expect(html).not.toContain("Create envelope");
    expect(html).toContain("Its envelope can be created once every document is made.");
  });
});
