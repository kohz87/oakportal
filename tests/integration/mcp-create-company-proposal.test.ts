import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { applyNewCompany } from "@/server/intake/appliers/apply-new-company";
import { createCompanyProposalTool } from "@/server/mcp/tools/create-company-proposal";
import { acceptAllFields } from "./helpers/accept-all-fields";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const CREATOR_GRANTS: [string, PermissionAction][] = [["companies", "CREATE"], ["companies", "READ"], ["acra", "READ"], ["intake", "READ"]];
const APPROVER_GRANTS: [string, PermissionAction][] = [["companies", "CREATE"], ["companies", "READ"], ["intake", "READ"], ["intake", "APPROVE"]];

let workspaceId: string;
let approverUserId: string;
let agent: Ctx;
let approver: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const ws = await makeWorkspace("mcp-new-company");
  workspaceId = ws.id;
  const creatorRole = await makeRole(ws.id, CREATOR_GRANTS);
  const creator = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(creator.id, ws.id, creatorRole.id);
  agent = { ...personCtx(creator.id, ws.id, creatorRole.id), actor: "agent", channel: "mcp", actorName: "Score" };
  const approverRole = await makeRole(ws.id, APPROVER_GRANTS);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, ws.id, approverRole.id);
  approverUserId = approverUser.id;
  approver = personCtx(approverUser.id, ws.id, approverRole.id);
  await db.acraEntity.create({
    data: {
      workspaceId: ws.id,
      uen: "202312345M",
      entityName: "Kopi Lane Holdings Pte. Ltd.",
      entityStatus: "Live",
      entityType: "Local Company",
      companyTypeDescription: "Private Company Limited By Shares",
      registrationIncorporateDate: "2018-12-03",
      block: "21",
      streetName: "Lorong Mee Pok",
      levelNo: "03",
      unitNo: "07",
      buildingName: "Kopi Tower",
      postalCode: "123456",
      primarySsicCode: "56301",
      primarySsicDescription: "Cafes",
      dataAsOf: "2026-11-01",
    },
  });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// Proposes, accepts every field as the approver would, and returns what applyNewCompany needs. The applier is called directly;
// the real applyProposal path is covered by onboarding-approval-flow.test.ts.
async function approveProposal(proposalId: string, approverCtx: Ctx = approver) {
  await acceptAllFields(approver, { proposalId });
  const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
  const fields = await db.proposalField.findMany({ where: { proposalId, decision: "ACCEPTED" } });
  await applyNewCompany(approverCtx, proposal, fields);
}

describe("create company proposal", () => {
  it("prefills from the ACRA mirror, then creates the company as the approver once accepted", async () => {
    const out = (await createCompanyProposalTool.run(agent, { uen: "202312345M", reason: "Client asked us to set up the file." })) as {
      proposalId: string;
      prefilledFromAcra: string[];
    };
    expect(out.prefilledFromAcra).toEqual(expect.arrayContaining(["name", "entityType", "registeredAddress", "primarySsicCode"]));
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: out.proposalId } });
    expect(proposal.resource).toBe("companies");
    expect(proposal.companyId).toBeNull();
    const fields = await db.proposalField.findMany({ where: { proposalId: out.proposalId } });
    expect(fields.every((f) => f.fieldKey.startsWith("newCompany."))).toBe(true);
    expect(fields.find((f) => f.fieldKey === "newCompany.entityType")?.incomingValue).toBe("PRIVATE_LIMITED");

    await approveProposal(out.proposalId);
    const company = await db.company.findFirstOrThrow({ where: { workspaceId, uen: "202312345M" } });
    expect(company.name).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(company.entityType).toBe("PRIVATE_LIMITED");
    const audit = await db.auditLog.findFirst({ where: { workspaceId, action: "COMPANY_CREATED", resourceId: company.id } });
    expect(audit?.actorId).toBe(approverUserId);
  });

  it("prefills nothing without acra:read, and refuses a proposal with no name", async () => {
    const noAcraRole = await makeRole(workspaceId, [["companies", "CREATE"], ["intake", "READ"]]);
    const noAcra: Ctx = { ...agent, roleId: noAcraRole.id };
    const out = (await createCompanyProposalTool.run(noAcra, {
      uen: "201900011Z",
      name: "Sunrise Lane Trading Pte. Ltd.",
      reason: "Walk-in client.",
    })) as { prefilledFromAcra: string[] };
    expect(out.prefilledFromAcra).toEqual([]);
    await expect(createCompanyProposalTool.run(noAcra, { uen: "201900022Y", reason: "No name given." })).rejects.toThrow(ValidationError);
  });

  it("refuses a UEN that is live, in the recycle bin, or a live name already in use, at proposal", async () => {
    await db.company.create({ data: { workspaceId, uen: "201100033X", name: "Teh Tarik Works Pte. Ltd." } });
    await expect(createCompanyProposalTool.run(agent, { uen: "201100033X", name: "Other Name", reason: "Repeat." })).rejects.toThrow(
      /already exists: Teh Tarik Works/,
    );
    await db.company.create({ data: { workspaceId, uen: "201100044W", name: "Bin Company Pte. Ltd.", deletedAt: new Date() } });
    await expect(createCompanyProposalTool.run(agent, { uen: "201100044W", name: "Other Name", reason: "Repeat." })).rejects.toThrow(
      /recycle bin/,
    );
    await db.company.create({ data: { workspaceId, uen: "201100055V", name: "Mamak Corner Pte. Ltd." } });
    await expect(
      createCompanyProposalTool.run(agent, { uen: "201100066U", name: "mamak corner pte. ltd.", reason: "Repeat." }),
    ).rejects.toThrow(ConflictError);
  });

  it("refuses a second pending proposal for the same UEN", async () => {
    await createCompanyProposalTool.run(agent, { uen: "201100077T", name: "Pending Twice Pte. Ltd.", reason: "First ask." });
    await expect(
      createCompanyProposalTool.run(agent, { uen: "201100077T", name: "Pending Twice Pte. Ltd.", reason: "Second ask." }),
    ).rejects.toThrow(/already waiting in the inbox/);
  });

  it("refuses at apply when the company was created after the proposal, and creates nothing", async () => {
    const out = (await createCompanyProposalTool.run(agent, { uen: "201100088S", name: "Late Clash Pte. Ltd.", reason: "Late clash." })) as {
      proposalId: string;
    };
    await db.company.create({ data: { workspaceId, uen: "201100088S", name: "Created Meanwhile Pte. Ltd." } });
    await expect(approveProposal(out.proposalId)).rejects.toThrow(/already exists: Created Meanwhile/);
    expect(await db.company.count({ where: { workspaceId, uen: "201100088S" } })).toBe(1);
  });

  it("applies only as an approver who holds companies:create", async () => {
    const out = (await createCompanyProposalTool.run(agent, { uen: "201100099R", name: "Weak Approval Pte. Ltd.", reason: "Weak approver." })) as {
      proposalId: string;
    };
    const weakRole = await makeRole(workspaceId, [["intake", "READ"], ["intake", "APPROVE"]]);
    const weakUser = await makeUser({ name: "Weak Approver" });
    await makeMembership(weakUser.id, workspaceId, weakRole.id);
    const weak = personCtx(weakUser.id, workspaceId, weakRole.id);
    await expect(approveProposal(out.proposalId, weak)).rejects.toThrow(PermissionError);
    await expect(approveProposal(out.proposalId, weak)).rejects.toThrow(/Approving this needs the companies create permission/);
    expect(await db.company.count({ where: { workspaceId, uen: "201100099R" } })).toBe(0);
  });

  it("ignores a forged officer field, creates no officer, and refuses an NRIC in the reason or an owner who is not a member", async () => {
    const out = (await createCompanyProposalTool.run(agent, { uen: "201100110Q", name: "Forged Party Pte. Ltd.", reason: "Forged party." })) as {
      proposalId: string;
    };
    await db.proposalField.create({
      data: {
        workspaceId,
        proposalId: out.proposalId,
        fieldKey: "newCompany.officers",
        label: "Forged",
        incomingValue: [{ name: "Forged Officer", idNumber: "S1234567A" }],
        decision: "ACCEPTED",
      },
    });
    await approveProposal(out.proposalId);
    const company = await db.company.findFirstOrThrow({ where: { workspaceId, uen: "201100110Q" } });
    expect(await db.companyOfficer.count({ where: { companyId: company.id } })).toBe(0);

    await expect(
      createCompanyProposalTool.run(agent, { uen: "201100121P", name: "Nric Pte. Ltd.", reason: "Holder S1234567A" }),
    ).rejects.toThrow(/Remove ID numbers/);
    await expect(
      createCompanyProposalTool.run(agent, { uen: "201100143M", name: "Ssic Pte. Ltd.", reason: "Check the code.", primarySsicDescription: "S1234567D" }),
    ).rejects.toThrow(/Remove ID numbers/);
    await expect(
      (async () => createCompanyProposalTool.run(agent, { uen: "201100144L", name: "Ssic Pte. Ltd.", reason: "Check the code.", primarySsicCode: "S1234567D" }))(),
    ).rejects.toThrow(/5-digit SSIC code/);
    await expect(
      createCompanyProposalTool.run(agent, { uen: "201100132N", name: "Owner Pte. Ltd.", reason: "Owner check.", ownerUserId: "not-a-member" }),
    ).rejects.toThrow(/Choose an owner/);
  });
});
