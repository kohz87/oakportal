// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { cancelOrphanOccurrences } from "@/server/billing/generate/cancel-orphan-occurrences";
import { reopenCancelledOccurrences } from "@/server/billing/generate/reopen-cancelled-occurrences";
import { expectedOccurrenceKey } from "@/server/billing/generate/expected-occurrence";
import { PAUSED_REASON } from "@/server/billing/generate/cancellation-reasons";
import { POSTPAID_GENERATION_PREFIX } from "@/server/billing/billing-constants";
import { getScopedDb } from "@/lib/db/scoped";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { restoreCompany } from "@/server/companies/restore-company";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { refreshCurrentValues } from "@/server/intake/refresh-current-values";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

let workspaceId = "";
let ctx: Ctx;
let variantId = "";
const staffUsers: string[] = [];

beforeAll(async () => {
  workspaceId = (await createTestWorkspace(db, "roundfix")).workspaceId;
  ctx = makeSystemCtx(workspaceId, "Round fixes test", ["billing:read", "billing:update"]);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  variantId = (await db.serviceVariant.create({ data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual", serviceCadence: "ANNUALLY" } })).id;
});
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
  for (const id of staffUsers) await deleteTestWorkspace(db, id);
});

async function makeLine(status: "ACTIVE" | "PAUSED") {
  const suffix = uniqueSuffix();
  const company = await db.company.create({ data: { workspaceId, uen: "T" + suffix.slice(0, 8).toUpperCase() + "K", name: "Kopi Lane Holdings " + suffix } });
  const service = await db.clientService.create({
    data: { workspaceId, companyId: company.id, serviceVariantId: variantId, familyName: "Corporate Secretarial", serviceName: "Corporate Secretarial Services", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2028-01-01"), status, billingDisposition: "CONFIGURED" },
  });
  const line = await db.clientServiceFeeLine.create({
    data: { workspaceId, clientServiceId: service.id, description: "Annual fee", billingFrequency: "MONTHLY", billingTiming: "POSTPAID", billingStartDate: dayKeyToDbDate("2028-01-01"), displayOrder: 0, amountCents: BigInt(10000) } as never,
  });
  return { company, service, line };
}

function row(f: { company: { id: string }; service: { id: string }; line: { id: string } }, day: string, key: string, over: Record<string, unknown> = {}) {
  return db.billingOccurrence.create({
    data: {
      workspaceId, companyId: f.company.id, clientServiceId: f.service.id, feeLineId: f.line.id, billingPeriodKey: key, scheduleEntryKey: "",
      generationKey: "manual-" + f.line.id, calculatedExpectedDate: dayKeyToDbDate(day), operativeExpectedDate: dayKeyToDbDate(day),
      baseAmountCents: BigInt(10000), baseCurrency: "SGD", operativeAmountCents: BigInt(10000), operativeCurrency: "SGD", status: "OPEN", ...over,
    } as never,
  });
}

describe("paused service and postpaid rows", () => {
  it("leaves an open postpaid row alone when the service is paused", async () => {
    const f = await makeLine("PAUSED");
    const future = shiftDayKey(singaporeDayKey(new Date()), 30);
    const post = await row(f, future, "post", { generationKey: POSTPAID_GENERATION_PREFIX + "x" });
    const pre = await row(f, future, "pre");
    await getScopedDb(ctx).$transaction((tx) => cancelOrphanOccurrences(tx));
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: post.id } })).status).toBe("OPEN");
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: pre.id } })).status).toBe("CANCELLED");
  });

  it("never reopens a row a person cancelled, even with a system-looking reason", async () => {
    const f = await makeLine("ACTIVE");
    const user = await makeUser({ name: "Daniel Ong" });
    const cancelled = await row(f, "2028-03-01", "p1", { status: "CANCELLED", cancelledAt: new Date(), cancelledById: user.id, cancellationReason: PAUSED_REASON });
    const entry = { feeLineId: f.line.id, generationKey: cancelled.generationKey, billingPeriodKey: "p1" } as never;
    await getScopedDb(ctx).$transaction((tx) => reopenCancelledOccurrences(tx, [entry]));
    expect((await db.billingOccurrence.findUniqueOrThrow({ where: { id: cancelled.id } })).status).toBe("CANCELLED");
    void expectedOccurrenceKey;
  });
});

describe("restoring an archived company resumes the services the archive paused", () => {
  it("resumes archive-paused services only", async () => {
    const staff = await makeVaultUser("restore-resume", [["companies", "DELETE"], ["companies", "UPDATE"], ["vault", "READ"], ["vault", "UPDATE"], ["services", "UPDATE"]]);
    staffUsers.push(staff.workspaceId);
    const fam = await db.serviceFamily.create({ data: { workspaceId: staff.workspaceId, code: "FAM_" + uniqueSuffix(), name: "Corp sec" } });
    const variant = await db.serviceVariant.create({ data: { workspaceId: staff.workspaceId, familyId: fam.id, code: "VAR_" + uniqueSuffix(), name: "Annual", serviceCadence: "ANNUALLY" } });
    const mk = (name: string, status: "ACTIVE" | "PAUSED") =>
      db.clientService.create({
        data: { workspaceId: staff.workspaceId, companyId: staff.company.id, serviceVariantId: variant.id, familyName: "F", serviceName: name, serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2026-01-01"), status, billingDisposition: "NOT_REQUIRED" } as never,
      });
    const active = await mk("Active one", "ACTIVE");
    const manual = await mk("Paused by a person", "PAUSED");
    await softDeleteCompany(staff.ctx, { companyId: staff.company.id });
    await restoreCompany(staff.ctx, { companyId: staff.company.id });
    const status = async (id: string) => (await db.clientService.findUniqueOrThrow({ where: { id } })).status;
    expect(await status(active.id)).toBe("ACTIVE");
    expect(await status(manual.id)).toBe("PAUSED");
  });
});

describe("merging contacts that share a document", () => {
  it("does not fail when two sources are linked to the same document", async () => {
    const staff = await makeVaultUser("merge-shared", [["contacts", "DELETE"], ["contacts", "READ"]]);
    staffUsers.push(staff.workspaceId);
    const c = (n: string) => db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: n, firstName: n.split(" ")[0], lastName: "Tan" } });
    const [master, a, b] = [await c("Mei Ling Tan"), await c("Mei Lin Tan"), await c("Meiling Tan")];
    const file = await db.storedFile.create({ data: { workspaceId: staff.workspaceId, storageKey: "test/rf-" + Date.now(), name: "id.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) } });
    const doc = await db.document.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, fileId: file.id, category: "TREASURY", fileName: "id.pdf", originalFileName: "id.pdf", documentType: "ID copy", uploadedById: staff.userId } });
    for (const x of [a, b]) await db.documentContactLink.create({ data: { workspaceId: staff.workspaceId, documentId: doc.id, contactId: x.id, createdById: staff.userId } });
    await mergeContacts(staff.ctx, { masterContactId: master.id, sourceContactIds: [a.id, b.id], idempotencyKey: "rf-merge-" + Date.now(), matchingReasons: [] });
    const links = await db.documentContactLink.findMany({ where: { documentId: doc.id } });
    expect(links.map((l) => l.contactId)).toEqual([master.id]);
  });
});

describe("opening an intake item during a restore", () => {
  it("carries on with the stored values when the workspace is not writable", async () => {
    const staff = await makeVaultUser("intake-restore", [["contacts", "READ"], ["companies", "READ"]]);
    staffUsers.push(staff.workspaceId);
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" } });
    const proposal = await db.proposal.create({
      data: { workspaceId: staff.workspaceId, source: "FORM", sourceName: "Form", resource: "contacts", changes: {}, title: "Update", status: "PENDING", contactId: contact.id },
    });
    const field = await db.proposalField.create({
      data: { workspaceId: staff.workspaceId, proposalId: proposal.id, fieldKey: "contact.fullName", label: "Name", currentValue: "Old Name", incomingValue: "Mei Ling Tan" },
    });
    await db.workspace.update({ where: { id: staff.workspaceId }, data: { restoringSince: new Date() } });
    const out = await refreshCurrentValues(staff.ctx, proposal, [field]);
    expect(out).toHaveLength(1);
    expect(out[0].currentValue).toBe("Mei Ling Tan");
    expect((await db.proposalField.findUniqueOrThrow({ where: { id: field.id } })).currentValue).toBe("Old Name");
    await db.workspace.update({ where: { id: staff.workspaceId }, data: { restoringSince: null } });
  });
});
