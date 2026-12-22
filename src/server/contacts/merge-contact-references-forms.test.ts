import { describe, expect, it, vi } from "vitest";
import { loadResponseLinks } from "@/server/forms/responses/load-response-links";
import { mergeContactReferences } from "./merge-contact-references";

const scoped = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => scoped.db }));

type Response = { id: string; workspaceId: string; contactId: string | null; metadata: unknown };
type Proposal = { sourceRef: string; contactId: string | null; status?: string };
type FormLink = { submissionId: string; contactId: string };

// A fake transaction: responses, intake items and contacts in memory; every other model finds and changes nothing.
function fakeTx(data: { responses: Response[]; proposals?: Proposal[]; formLinks?: FormLink[]; archived?: string[] }) {
  const updates: unknown[] = [];
  const model = () => ({ updateMany: vi.fn(async () => ({ count: 0 })), findMany: vi.fn(async () => []), deleteMany: vi.fn(async () => ({ count: 0 })) });
  const proposals = data.proposals ?? [];
  const formLinks = data.formLinks ?? [];
  const repoint = (rows: { contactId: string | null }[], from: string[], to: string) => {
    const hit = rows.filter((row) => from.includes(row.contactId ?? ""));
    for (const row of hit) row.contactId = to;
    return { count: hit.length };
  };
  type Where = { id?: unknown; contactId?: unknown; metadata?: { equals: string } };
  const tx = new Proxy(
    {
      $queryRaw: async (sql: { values: unknown[] }) => data.responses.filter((row) => row.id === sql.values[0]).map((row) => ({ metadata: row.metadata })),
      formSubmission: {
        updateMany: async (args: { where: { id?: string | { in: string[] }; contactId?: { in: string[] } | null }; data: Partial<Response> }) => {
          updates.push(args);
          const { id, contactId } = args.where;
          const hit = data.responses.filter(
            (row) =>
              (id === undefined || (typeof id === "string" ? row.id === id : id.in.includes(row.id))) &&
              (contactId === undefined || (contactId === null ? row.contactId === null : contactId.in.includes(row.contactId ?? ""))),
          );
          for (const row of hit) Object.assign(row, args.data);
          return { count: hit.length };
        },
        findMany: async ({ where }: { where: Where & { OR?: { metadata: { equals: string } }[] } }) => {
          if (where.OR) {
            const ids = where.OR.map((part) => part.metadata.equals);
            return data.responses.filter((row) => ids.includes((row.metadata as { removedLinks?: { contact?: string } } | null)?.removedLinks?.contact ?? ""));
          }
          const ids = (where.id as { in: string[] }).in;
          return data.responses.filter((row) => ids.includes(row.id) && row.contactId === null);
        },
      },
      proposal: {
        updateMany: async ({ where, data: to }: { where: { contactId: { in: string[] } }; data: { contactId: string } }) =>
          repoint(proposals.filter((row) => row.status === "PENDING"), where.contactId.in, to.contactId),
        findMany: async ({ where }: { where: { contactId?: { in: string[] }; sourceRef?: { in: string[] } } }) =>
          proposals.filter((row) => (where.sourceRef ? where.sourceRef.in.includes(row.sourceRef) : (where.contactId?.in.includes(row.contactId ?? "") ?? true))),
      },
      contactFormLink: {
        updateMany: async ({ where, data: to }: { where: { contactId: { in: string[] } }; data: { contactId: string } }) => repoint(formLinks, where.contactId.in, to.contactId),
        findMany: async ({ where }: { where: { submissionId: { in: string[] } } }) => formLinks.filter((row) => where.submissionId.in.includes(row.submissionId)),
      },
      contact: {
        findMany: async ({ where }: { where: { id: { in: string[] } } }) => where.id.in.filter((id) => !(data.archived ?? []).includes(id)).map((id) => ({ id })),
      },
    } as Record<string, unknown>,
    { get: (target, key: string) => (target[key] ??= model()) },
  );
  scoped.db = tx;
  return { tx: tx as never, updates };
}

// The contact the response page shows once the sources are archived, as the merge leaves them.
async function shownAfter(row: Response, archived: string[], data: { proposals?: Proposal[]; formLinks?: FormLink[] }) {
  fakeTx({ responses: [row], ...data, archived });
  const links = await loadResponseLinks({} as never, [{ ...row, companyId: null }]);
  return links.get(row.id)!.contactId;
}

const response = (id: string, extra: Partial<Response> = {}): Response => ({ id, workspaceId: "ws1", contactId: null, metadata: null, ...extra });

// A response linked to a merged contact follows it to the master (NF13).
describe("mergeContactReferences: form responses", () => {
  it("moves every response link of the sources, deleted responses included, and counts them", async () => {
    const rows = [response("s1", { contactId: "a" }), response("s2", { contactId: "b" })];
    const { tx } = fakeTx({ responses: rows });
    const counts = await mergeContactReferences(tx, "master", ["a", "b"]);
    expect(rows.map((row) => row.contactId)).toEqual(["master", "master"]);
    expect(counts.formResponses).toBe(2);
  });

  it("links the master where a decided intake item was showing a source", async () => {
    const rows = [response("s1")];
    const { tx } = fakeTx({ responses: rows, proposals: [{ sourceRef: "s1", contactId: "a" }] });
    const counts = await mergeContactReferences(tx, "master", ["a"]);
    expect(rows[0]!.contactId).toBe("master");
    expect(counts.formResponses).toBe(1);
  });

  it("stores no link for a pending item, which moves to the master itself", async () => {
    const rows = [response("s1")];
    // The older decided item is not the one shown.
    const { tx } = fakeTx({ responses: rows, proposals: [{ sourceRef: "s1", contactId: "a", status: "PENDING" }, { sourceRef: "s1", contactId: "a", status: "APPLIED" }] });
    const counts = await mergeContactReferences(tx, "master", ["a"]);
    expect(rows[0]!.contactId).toBeNull();
    expect(counts.formResponses).toBe(0);
  });

  it("leaves a response that shows a newer intake item's other contact", async () => {
    const rows = [response("s1")];
    // Newest first, as the database returns them.
    const { tx } = fakeTx({ responses: rows, proposals: [{ sourceRef: "s1", contactId: "other" }, { sourceRef: "s1", contactId: "a" }] });
    await mergeContactReferences(tx, "master", ["a"]);
    expect(rows[0]!.contactId).toBeNull();
  });

  it("keeps a removed contact removed, under the master's id, with the other metadata", async () => {
    const rows = [response("s1", { metadata: { responseTags: ["zz"], removedLinks: { company: "c1", contact: "a" } } })];
    const { tx } = fakeTx({ responses: rows, proposals: [{ sourceRef: "s1", contactId: "a" }] });
    await mergeContactReferences(tx, "master", ["a"]);
    expect(rows[0]).toMatchObject({ contactId: null, metadata: { responseTags: ["zz"], removedLinks: { company: "c1", contact: "master" } } });
  });

  // "a" was removed and Intake relinked to the master, or the other way round: the response showed one of the two.
  it.each([
    ["a pending item on the master, after the source was removed", "a", "master", "PENDING"],
    ["a decided item on the master, after the source was removed", "a", "master", "APPLIED"],
    ["a pending item on the source, after the master was removed", "master", "a", "PENDING"],
    ["a decided item on the source, after the master was removed", "master", "a", "APPLIED"],
  ])("keeps showing the merged contact: %s", async (_name, removed, item, status) => {
    const row = response("s1", { metadata: { responseTags: ["zz"], removedLinks: { company: "c1", contact: removed } } });
    const data = { proposals: [{ sourceRef: "s1", contactId: item, status }] };
    const { tx } = fakeTx({ responses: [row], ...data });
    await mergeContactReferences(tx, "master", ["a"]);
    expect(row.metadata).toEqual({ responseTags: ["zz"], removedLinks: { company: "c1" } });
    expect(await shownAfter(row, ["a"], data)).toBe("master");
  });

  it("keeps showing a personal link's contact when the master was the one removed", async () => {
    const row = response("s1", { metadata: { removedLinks: { contact: "master" } } });
    const data = { formLinks: [{ submissionId: "s1", contactId: "a" }] };
    const { tx } = fakeTx({ responses: [row], ...data });
    await mergeContactReferences(tx, "master", ["a"]);
    expect(await shownAfter(row, ["a"], data)).toBe("master");
  });

  it("keeps a removed personal link's contact removed", async () => {
    const row = response("s1", { metadata: { removedLinks: { contact: "a" } } });
    const data = { formLinks: [{ submissionId: "s1", contactId: "a" }] };
    const { tx } = fakeTx({ responses: [row], ...data });
    await mergeContactReferences(tx, "master", ["a"]);
    expect(await shownAfter(row, ["a"], data)).toBeNull();
  });

  it("does not move a removal mark onto the master when the response shows someone else", async () => {
    const row = response("s1", { metadata: { removedLinks: { contact: "a" } } });
    const data = { proposals: [{ sourceRef: "s1", contactId: "other", status: "PENDING" }] };
    const { tx } = fakeTx({ responses: [row], ...data });
    await mergeContactReferences(tx, "master", ["a"]);
    // A later link to the master in Intake must show.
    expect(await shownAfter(row, ["a"], { proposals: [{ sourceRef: "s1", contactId: "master", status: "PENDING" }] })).toBe("master");
  });

  it("handles one source removed and another linked in Intake", async () => {
    const row = response("s1", { metadata: { removedLinks: { contact: "a" } } });
    const data = { proposals: [{ sourceRef: "s1", contactId: "b", status: "APPLIED" }] };
    const { tx } = fakeTx({ responses: [row], ...data });
    await mergeContactReferences(tx, "master", ["a", "b"]);
    expect(await shownAfter(row, ["a", "b"], data)).toBe("master");
  });
});
