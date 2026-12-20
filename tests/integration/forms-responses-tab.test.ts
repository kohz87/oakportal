import "./load-test-env";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as exportRoute } from "@/app/(staff)/documents/forms/[id]/responses/export/route";
import { db } from "@/lib/db/client";
import { listSubmissions } from "@/server/forms/list-submissions";
import { parseResponseFilter } from "@/server/forms/responses/parse-response-filter";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

const session = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => session.ctx }));

let fx: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "9a".repeat(32);
  fx = await makeResponseFixture("forms-tab");
  session.ctx = fx.staff.ctx;
  await fx.addResponse({ answers: { name: "Tab one" } });
  await fx.addResponse({ answers: { name: "Tab two" } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
});

const get = (query: string) => exportRoute(new Request("https://portal.example.test/x?" + query), { params: Promise.resolve({ id: fx.formId }) });

describe("what the Responses tab and the export route really pass", () => {
  it("lists with the parser's own output for a plain address (dates null, no filters)", async () => {
    const parsed = parseResponseFilter({ tab: "responses" });
    const page = await listSubmissions(fx.staff.ctx, { formId: fx.formId, ...parsed.filter, page: parsed.page, pageSize: parsed.pageSize });
    expect(page.total).toBe(2);
  });

  it("lists with the most tags the parser allows", async () => {
    const tags = Array.from({ length: 20 }, (_, n) => "tag" + n);
    const parsed = parseResponseFilter({ tab: "responses", tag: tags });
    expect(parsed.filter.tags).toHaveLength(20);
    const page = await listSubmissions(fx.staff.ctx, { formId: fx.formId, ...parsed.filter });
    expect(page.total).toBe(0);
  });

  it("downloads an export for each scope with no dates in the address", async () => {
    const ids = (await db.formSubmission.findMany({ where: { formId: fx.formId }, select: { id: true }, take: 1 })).map((row) => row.id);
    for (const query of ["scope=all", "scope=filtered", "scope=selected&ids=" + ids.join(",")]) {
      const reply = await get(query);
      expect(reply.status, query).toBe(200);
      const zip = await JSZip.loadAsync(new Uint8Array(await reply.arrayBuffer()));
      expect(zip.file("xl/worksheets/sheet1.xml")).not.toBeNull();
    }
  });
});
