import "./load-test-env";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeBatchEnvelope } from "@/server/generation/signing/make-batch-envelope";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeSigningBatchFixture } from "./helpers/make-signing-batch-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { signingBatchDriver } from "./helpers/signing-batch-driver";

// The page, the draft and the sealed envelope each read the effective date of the agreement for themselves.
describe.skipIf(!existsSync(chromePath()))("a letter whose effective date is its agreement's, from Generate documents to the envelope", () => {
  let t: Awaited<ReturnType<typeof makeSigningBatchFixture>>;
  let ctx: Ctx;
  let letter: { id: string };
  let agreementId: string;
  const workspaces: string[] = [];
  const { make, input, envelopes } = signingBatchDriver(() => ctx, () => t.ws.id);
  const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
  const section = (id: string, attrs: object, ...content: object[]) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

  beforeAll(() => {
    process.env.MAIL_MODE = "outbox";
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  beforeEach(async () => {
    t = await makeSigningBatchFixture("agreement-date-seal");
    workspaces.push(t.ws.id);
    const rights = ["generation READ", "generation CREATE", "generation UPDATE", "templates READ", "companies READ", "contacts READ", "vault CREATE", "vault READ", "vault UPDATE", "esigning READ", "esigning CREATE", "esigning UPDATE", "billing READ"].map((one) => one.split(" "));
    const [role, user] = [await makeRole(t.ws.id, rights as never), await makeUser({ name: "ZZ UX TEST Sender with Money" })];
    await makeMembership(user.id, t.ws.id, role.id);
    ctx = personCtx(user.id, t.ws.id, role.id);
    const content = [line("Agreed with {{company.name}} with effect from {{agreement.effectiveDate}}."), section("cos", {}, { type: "oakAgreement", attrs: { prints: { part: "companies", lines: null } } }), section("sign", { repeat: "directors" }, { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"] } })];
    letter = (await createTemplate(t.maker, { name: "ZZ UX TEST Services letter", category: "CONTRACT", pageSize: "A4", contentJson: { type: "doc", content } } as never)).value;
    const [company] = t.companies;
    const own = await db.generatedDocument.create({ data: { workspaceId: t.ws.id, companyId: company!.id, title: "ZZ UX TEST Agreement", content: "", placeholderData: {}, createdById: user.id, status: "DRAFT" } });
    agreementId = (await db.serviceAgreement.create({ data: { workspaceId: t.ws.id, generatedDocumentId: own.id, primaryCompanyId: company!.id, authorizedRepresentativeSnapshots: [], signerContactIds: [], agreementDate: new Date("2026-11-25"), status: "DRAFT", entities: { create: { companyId: company!.id, nameSnapshot: "ZZ Kopi", uenSnapshot: "ZZ", displayOrder: 0 } } } })).id;
  }, 60_000);
  afterAll(async () => {
    for (const id of workspaces) await deleteTestWorkspace(db, id);
  });
  const set = (data: object) => db.serviceAgreement.update({ where: { id: agreementId }, data });

  it("goes with the date that was on the screen, agreed or of the activation, and is finalised with it", async () => {
    for (const [data, date] of [[{ activatedAt: new Date("2026-12-10T04:00:00Z") }, "10 Dec 2026"], [{ effectiveDate: new Date("2027-01-01") }, "1 Jan 2027"]] as const) {
      await set(data);
      const made = await make([letter], [t.companies[0]!], "zz-dated-" + date.replaceAll(" ", "-"));
      expect(await makeBatchEnvelope(ctx, input(made, 0, t.companies))).toMatchObject({ status: "ready" });
      const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: made.drafts[0]!.id } });
      expect(doc.status).toBe("FINALIZED");
      expect(doc.content.replace(/<[^>]+>/g, "")).toContain("with effect from " + date + ".");
    }
    expect(await envelopes()).toHaveLength(2);
  }, 180_000);

  it("does not go when the agreement got another date after it was made", async () => {
    await set({ effectiveDate: new Date("2027-01-01") });
    const made = await make([letter], [t.companies[0]!], "zz-dated-late");
    await set({ effectiveDate: new Date("2027-02-01") });
    await expect(makeBatchEnvelope(ctx, input(made, 0, t.companies))).rejects.toThrow("printed 1 Jan 2027 as the effective date and now shows 1 Feb 2027, as its agreement says");
    expect(await envelopes()).toEqual([]);
  }, 120_000);
});
