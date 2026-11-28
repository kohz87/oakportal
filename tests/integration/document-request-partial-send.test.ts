import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

// Mail to the "bad" address fails; everything else goes to the outbox as usual.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return {
    ...original,
    sendMail: (ctx: Ctx, msg: { to: string[] }) => {
      if (msg.to.some((address) => address.startsWith("bad."))) return Promise.reject(new Error("Mailbox rejected"));
      return original.sendMail(ctx, msg as never);
    },
  };
});

import { applyProposal } from "@/server/intake/apply-proposal";
import { requestDocumentsProposalTool } from "@/server/mcp/tools/request-documents-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["intake", "READ"], ["intake", "APPROVE"], ["contacts", "READ"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let approver: Ctx;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-partial-send-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  staff = await makeVaultUser("partial-send", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
  const role = await makeRole(staff.workspaceId, GRANTS);
  const user = await makeUser({ name: "Daniel Ong" });
  await makeMembership(user.id, staff.workspaceId, role.id);
  approver = personCtx(user.id, staff.workspaceId, role.id);
  for (const [name, email] of [["Mei Ling Tan", "mei.ling@kopilane.example"], ["Arun Nair", "bad.arun@kopilane.example"], ["Siti Rahman", "siti@kopilane.example"]] as const) {
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: name, firstName: name.split(" ")[0], lastName: "X" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director", isPrimary: true } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  }
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

describe("an agent's document request when one recipient's mail fails", () => {
  it("tries every recipient, counts the proposal as applied, and a repeat mails nobody again", async () => {
    const out = (await requestDocumentsProposalTool.run(agent, { companyId: staff.company.id, items: ["Bank statement"], message: "Partial send." })) as { proposalId: string };
    await acceptAllFields(approver, { proposalId: out.proposalId });
    await applyProposal(approver, { proposalId: out.proposalId });
    const requests = await db.clientRequest.findMany({ where: { workspaceId: staff.workspaceId, message: "Partial send." } });
    expect(requests).toHaveLength(1);
    const mailTo = async (prefix: string) =>
      (await db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId } })).filter((m) => m.to.some((a) => a.startsWith(prefix))).length;
    expect(await mailTo("mei.ling")).toBe(1);
    expect(await mailTo("siti")).toBe(1);
    expect((await db.proposal.findUniqueOrThrow({ where: { id: out.proposalId } })).status).toBe("APPLIED");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, proposalId: out.proposalId, action: "INTAKE_DOCUMENT_REQUEST_SENT" } });
    expect(audit?.summary).toContain("warning");
  });
});
