import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { storeFile } from "@/lib/storage/store-file";
import type { PreparedAgentEnvelope } from "@/server/esigning/prepare-agent-envelope";
import { applyProposal } from "@/server/intake/apply-proposal";
import { runAct } from "@/server/mcp/act/run-act";
import { addServiceProposalTool } from "@/server/mcp/tools/add-service-proposal";
import { createCompanyProposalTool } from "@/server/mcp/tools/create-company-proposal";
import { prepareEnvelopeTool } from "@/server/mcp/tools/prepare-envelope";
import { sendEnvelopeProposalTool } from "@/server/mcp/tools/send-envelope-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

// The real applyProposal for the three onboarding proposal kinds. The weak approver holds intake:approve and nothing else,
// the full one also holds what each underlying write needs.
const AGENT_GRANTS: [string, PermissionAction][] = [
  ...SIGNING_GRANTS,
  ["companies", "CREATE"], ["companies", "READ"], ["acra", "READ"],
  ["catalog", "READ"], ["services", "READ"], ["services", "CREATE"],
  ["vault", "CREATE"], ["vault", "READ"], ["generation", "READ"], ["contacts", "READ"],
  ["intake", "READ"],
];
const FULL_GRANTS: [string, PermissionAction][] = [
  ...SIGNING_GRANTS,
  ["companies", "CREATE"], ["companies", "READ"],
  ["catalog", "READ"], ["services", "READ"], ["services", "CREATE"],
  ["deadlines", "READ"], ["deadlines", "CREATE"], ["deadlines", "UPDATE"],
  ["contacts", "READ"], ["intake", "READ"], ["intake", "APPROVE"],
];
const WEAK_GRANTS: [string, PermissionAction][] = [["intake", "READ"], ["intake", "APPROVE"]];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let weak: Ctx;
let full: Ctx;
let storageDir: string;

async function approverCtx(name: string, grants: [string, PermissionAction][]): Promise<Ctx> {
  const role = await makeRole(staff.workspaceId, grants);
  const user = await makeUser({ name });
  await makeMembership(user.id, staff.workspaceId, role.id);
  return personCtx(user.id, staff.workspaceId, role.id);
}

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-onboarding-flow-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("onboarding-flow", AGENT_GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
  weak = await approverCtx("Weak Approver", WEAK_GRANTS);
  full = await approverCtx("Daniel Ong", FULL_GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

// Accepts every field (the decision is its own permission step), then runs the real apply.
async function approve(ctx: Ctx, proposalId: string) {
  await acceptAllFields(weak, { proposalId });
  return applyProposal(ctx, { proposalId });
}

async function statusOf(proposalId: string): Promise<string> {
  return (await db.proposal.findUniqueOrThrow({ where: { id: proposalId }, select: { status: true } })).status;
}

describe("approving an agent's new company", () => {
  it("refuses an approver without companies:create, then lets a full approver create it", async () => {
    const out = (await createCompanyProposalTool.run(agent, { uen: "201900011Z", name: "Sunrise Lane Trading Pte. Ltd.", reason: "Walk-in client." })) as { proposalId: string };
    await expect(approve(weak, out.proposalId)).rejects.toThrow(/Approving this needs the companies create permission/);
    expect(await statusOf(out.proposalId)).toBe("PENDING");
    expect(await db.company.count({ where: { workspaceId: staff.workspaceId, uen: "201900011Z" } })).toBe(0);

    const result = await applyProposal(full, { proposalId: out.proposalId });
    expect(result.outcome).toBe("APPLIED");
    expect(await statusOf(out.proposalId)).toBe("APPLIED");
    expect(await db.company.count({ where: { workspaceId: staff.workspaceId, uen: "201900011Z" } })).toBe(1);
  });
});

describe("approving an agent's add-service", () => {
  it("refuses an approver without services:create, then lets a full approver add it", async () => {
    const { variant } = await makeServiceCatalog(staff.workspaceId);
    const out = (await addServiceProposalTool.run(agent, {
      companyId: staff.company.id,
      serviceVariantId: variant.id,
      reason: "Client asked for the filing service",
      startDate: "2026-07-01",
    })) as { proposalId: string };
    await expect(approve(weak, out.proposalId)).rejects.toThrow(/Approving this needs/);
    expect(await statusOf(out.proposalId)).toBe("PENDING");
    expect(await db.clientService.count({ where: { companyId: staff.company.id } })).toBe(0);

    const result = await applyProposal(full, { proposalId: out.proposalId });
    expect(result.outcome).toBe("APPLIED");
    expect(await statusOf(out.proposalId)).toBe("APPLIED");
    expect(await db.clientService.count({ where: { companyId: staff.company.id, serviceVariantId: variant.id } })).toBe(1);
  });
});

describe("approving an agent's envelope send", () => {
  it("refuses an approver without esigning:update, then lets a full approver send it", async () => {
    const stored = await storeFile(staff.ctx, { name: "Share transfer.pdf", mimeType: "application/pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) });
    const doc = await db.document.create({
      data: {
        workspaceId: staff.workspaceId, companyId: staff.company.id, fileId: stored.id, category: "CONTRACTS",
        documentType: "Share transfer", fileName: "Share transfer.pdf", originalFileName: "Share transfer.pdf", uploadedById: staff.userId,
      },
    });
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopi.example", isPrimary: true } });
    const draft = (await runAct(
      agent,
      prepareEnvelopeTool,
      { companyId: staff.company.id, documents: [{ kind: "vault", id: doc.id }], signerContactIds: [contact.id] },
      "token-onboarding",
    )) as PreparedAgentEnvelope;
    const out = (await sendEnvelopeProposalTool.run(agent, { envelopeId: draft.envelopeId })) as { proposalId: string };

    await expect(approve(weak, out.proposalId)).rejects.toThrow(/Approving this needs/);
    expect(await statusOf(out.proposalId)).toBe("PENDING");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: draft.envelopeId } })).status).toBe("DRAFT");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId: draft.envelopeId, action: "SENT" } })).toBe(0);

    const result = await applyProposal(full, { proposalId: out.proposalId });
    expect(result.outcome).toBe("APPLIED");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: draft.envelopeId } })).status).toBe("SENT");
  });
});
