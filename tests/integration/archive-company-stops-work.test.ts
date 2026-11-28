import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { PermissionError } from "@/lib/errors";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { listDueReminderRequests } from "@/server/requests/due-reminder-requests";
import { loadOverdueRequestItems } from "@/server/home/load-overdue-request-items";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

const FULL: ["companies" | "vault" | "services", "READ" | "CREATE" | "UPDATE" | "DELETE"][] = [
  ["companies", "DELETE"], ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"], ["services", "UPDATE"],
];
let storageDir: string;
let variantId = "";

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-archive-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

// A company with one sent request (due yesterday, reminder due) and one active service.
async function setUp(label: string) {
  const staff = await makeVaultUser(label, FULL);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId: staff.workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({
    data: { workspaceId: staff.workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  variantId = variant.id;
  const service = await db.clientService.create({
    data: {
      workspaceId: staff.workspaceId, companyId: staff.company.id, serviceVariantId: variantId, familyName: "Corporate Secretarial",
      serviceName: "Corporate Secretarial Services", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2026-01-01"),
      status: "ACTIVE", billingDisposition: "NOT_REQUIRED",
    },
  });
  const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" } });
  await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true } });
  await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id, message: "Year-end papers.", dueDate: "2026-01-02", reminderIntervalDays: 3, recipientContactIds: [contact.id], items: ["Bank statement"],
  });
  await sendDocumentRequest(staff.ctx, created.id);
  await db.clientRequest.update({ where: { id: created.id }, data: { nextReminderAt: new Date(Date.now() - 60_000) } });
  return { staff, service, requestId: created.id };
}

describe("archiving a company stops its work", () => {
  it("cancels open document requests and pauses active services in the archive", async () => {
    const s = await setUp("archive-work");
    await softDeleteCompany(s.staff.ctx, { companyId: s.staff.company.id });
    const request = await db.clientRequest.findUniqueOrThrow({ where: { id: s.requestId } });
    expect(request.status).toBe("REQUEST_CANCELLED");
    expect(request.nextReminderAt).toBeNull();
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.service.id } })).status).toBe("PAUSED");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });

  it("refuses the archive, changing nothing, when the person cannot cancel requests", async () => {
    const s = await setUp("archive-noperm");
    const role = await makeRole(s.staff.workspaceId, [["companies", "DELETE"], ["services", "UPDATE"]]);
    const user = await makeUser({ name: "Daniel Ong" });
    await makeMembership(user.id, s.staff.workspaceId, role.id);
    const limited = personCtx(user.id, s.staff.workspaceId, role.id);
    await expect(softDeleteCompany(limited, { companyId: s.staff.company.id })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.company.findUniqueOrThrow({ where: { id: s.staff.company.id } })).deletedAt).toBeNull();
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.service.id } })).status).toBe("ACTIVE");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });
});

describe("reminders and Home skip an archived company", () => {
  it("leaves its request out of the reminder job and the Home overdue list even if the request is still open", async () => {
    const s = await setUp("archive-reminders");
    const system = makeSystemCtx(s.staff.workspaceId, "Reminders test", ["vault:read"]);
    expect((await listDueReminderRequests(system, new Date())).map((r) => r.id)).toContain(s.requestId);
    const clock = { now: new Date(), today: dayKeyToDbDate("2026-06-01"), todayKey: "2026-06-01" } as never;
    expect((await loadOverdueRequestItems(system, clock)).items.length).toBe(1);
    await db.company.update({ where: { id: s.staff.company.id }, data: { deletedAt: new Date() } });
    expect((await listDueReminderRequests(system, new Date())).map((r) => r.id)).not.toContain(s.requestId);
    expect((await loadOverdueRequestItems(system, clock)).items.length).toBe(0);
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });
});
