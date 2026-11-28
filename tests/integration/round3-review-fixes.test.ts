import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { PermissionError } from "@/lib/errors";
import { isProposed } from "@/lib/proposals/is-proposed";
import { applyProposal } from "@/server/intake/apply-proposal";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { restoreCompany } from "@/server/companies/restore-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { updateCompany } from "@/server/companies/update-company";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { resendFailedRecipients } from "@/server/requests/resend-failed-recipients";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { createTask } from "@/server/tasks/create-task";
import { pauseTask } from "@/server/tasks/pause-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const mail = vi.hoisted(() => ({ sent: [] as string[], failing: new Set<string>() }));
vi.mock("@/lib/mail/send-mail", () => ({
  sendMail: async (_ctx: unknown, input: { to: string[] }) => {
    await new Promise((resolve) => setTimeout(resolve, 40));
    if (mail.failing.has(input.to[0]!)) throw new Error("rejected");
    mail.sent.push(input.to[0]!);
  },
}));

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});
afterAll(() => undefined);

const FULL: [string, "READ" | "CREATE" | "UPDATE" | "DELETE" | "APPROVE"][] = [
  ["companies", "DELETE"], ["companies", "UPDATE"], ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"], ["services", "UPDATE"],
  ["intake", "READ"], ["intake", "APPROVE"],
];

async function withActiveService(label: string) {
  const staff = await makeVaultUser(label, FULL);
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({ data: { workspaceId: staff.workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" } });
  const variant = await db.serviceVariant.create({
    data: { workspaceId: staff.workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  const service = await db.clientService.create({
    data: {
      workspaceId: staff.workspaceId, companyId: staff.company.id, serviceVariantId: variant.id, familyName: "Corporate Secretarial",
      serviceName: "Kopi Lane annual filing", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2026-01-01"),
      status: "ACTIVE", billingDisposition: "NOT_REQUIRED",
    },
  });
  return { staff, service };
}

async function limitedCtx(workspaceId: string, grants: [string, "READ" | "UPDATE" | "APPROVE"][]) {
  const role = await makeRole(workspaceId, grants);
  const user = await makeUser({ name: "Daniel Ong" });
  await makeMembership(user.id, workspaceId, role.id);
  return personCtx(user.id, workspaceId, role.id);
}

describe("SHOULD 5: the refusal names its cause", () => {
  it("talks about restoring when an archived company is restored without services:update", async () => {
    const s = await withActiveService("r3-restore-msg");
    await softDeleteCompany(s.staff.ctx, { companyId: s.staff.company.id });
    const limited = await limitedCtx(s.staff.workspaceId, [["companies", "UPDATE"]]);
    const err = await restoreCompany(limited, { companyId: s.staff.company.id }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PermissionError);
    expect((err as Error).message).toMatch(/archiv/i);
    expect((err as Error).message).not.toMatch(/back to live|ended/i);
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });

  it("talks about moving back to live when an ended company goes live without services:update", async () => {
    const s = await withActiveService("r3-live-msg");
    await updateCompany(s.staff.ctx, { companyId: s.staff.company.id, status: "STRUCK_OFF" });
    const limited = await limitedCtx(s.staff.workspaceId, [["companies", "UPDATE"]]);
    await expect(updateCompany(limited, { companyId: s.staff.company.id, status: "LIVE" })).rejects.toThrow(/back to live/);
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });
});

async function twoRecipientRequest(label: string, failing: string) {
  const staff = await makeVaultUser(label, FULL);
  const ids: string[] = [];
  for (const [name, email] of [["Mei Ling Tan", "mei.ling@kopilane.example"], ["Daniel Koh", failing]] as const) {
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: name, firstName: name } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
    ids.push(contact.id);
  }
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id, message: "Please send these.", dueDate: null, reminderIntervalDays: 3, recipientContactIds: ids, items: ["Bank statement"],
  });
  mail.failing.add(failing);
  await expect(sendDocumentRequest(staff.ctx, created.id)).rejects.toThrow();
  mail.failing.clear();
  mail.sent.length = 0;
  return { staff, requestId: created.id };
}

describe("SHOULD 6: Send again claims each recipient", () => {
  it("mails a recipient once when two people press Send again together", async () => {
    const { staff, requestId } = await twoRecipientRequest("r3-resend-claim", "daniel@harbourline.example");
    const results = await Promise.allSettled([resendFailedRecipients(staff.ctx, requestId), resendFailedRecipients(staff.ctx, requestId)]);
    expect(mail.sent).toEqual(["daniel@harbourline.example"]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("frees the claim again when the mail fails, so a later try can send", async () => {
    const { staff, requestId } = await twoRecipientRequest("r3-resend-release", "aisha@kopilane.example");
    mail.failing.add("aisha@kopilane.example");
    await expect(resendFailedRecipients(staff.ctx, requestId)).rejects.toThrow(/could be emailed/);
    mail.failing.clear();
    await expect(resendFailedRecipients(staff.ctx, requestId)).resolves.toMatchObject({ sent: 1 });
    expect(mail.sent).toEqual(["aisha@kopilane.example"]);
    await deleteTestWorkspace(db, staff.workspaceId);
  });
});

describe("SHOULD 7: BizFile status that ends the company", () => {
  it("refuses the whole apply before any field applies when the approver cannot pause services", async () => {
    const s = await withActiveService("r3-intake-terminal");
    const limited = await limitedCtx(s.staff.workspaceId, [["intake", "READ"], ["intake", "APPROVE"], ["companies", "UPDATE"], ["companies", "READ"]]);
    const proposal = await db.proposal.create({
      data: { workspaceId: s.staff.workspaceId, source: "BIZFILE", sourceKind: "BIZFILE", sourceName: "BizFile", resource: "companies", title: "BizFile", companyId: s.staff.company.id, changes: {} },
    });
    const fields = [
      { key: "company.name", label: "Company name", incoming: "Kopi Lane Group Pte. Ltd.", current: "Kopi Lane Holdings Pte. Ltd." },
      { key: "company.status", label: "Status", incoming: "STRUCK_OFF", current: "LIVE" },
      { key: "company.registeredAddress", label: "Registered address", incoming: { streetName: "Kopi Lane", postalCode: "049712" }, current: null },
    ];
    for (const f of fields) {
      const row = await db.proposalField.create({
        data: { workspaceId: s.staff.workspaceId, proposalId: proposal.id, fieldKey: f.key, label: f.label, incomingValue: f.incoming as never, ...(f.current === null ? {} : { currentValue: f.current }) },
      });
      await decideProposalField(limited, { fieldId: row.id, decision: "ACCEPTED" });
    }
    await expect(applyProposal(limited, { proposalId: proposal.id })).rejects.toThrow(/pauses its active services/);
    expect((await db.company.findUniqueOrThrow({ where: { id: s.staff.company.id } })).name).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(await db.companyAddress.count({ where: { companyId: s.staff.company.id } })).toBe(0);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: proposal.id } })).status).toBe("PENDING");
    expect((await db.clientService.findUniqueOrThrow({ where: { id: s.service.id } })).status).toBe("ACTIVE");
    await deleteTestWorkspace(db, s.staff.workspaceId);
  });
});

describe("NOTE: an agent's task status change carries the proposed kind", () => {
  it("returns kind proposed with the proposal id", async () => {
    const staff = await makeVaultUser("r3-task-shape", [["tasks", "READ"], ["tasks", "CREATE"], ["tasks", "UPDATE"], ["companies", "READ"]]);
    const title = "Collect IDs " + uniqueSuffix();
    await createTask(staff.ctx, { title, companyId: staff.company.id });
    const task = await db.task.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, title } });
    const agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" } as typeof staff.ctx;
    const result = await pauseTask(agent, { taskId: task.id });
    expect(isProposed(result)).toBe(true);
    await deleteTestWorkspace(db, staff.workspaceId);
  });
});
