import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma, PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError, ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { applyProposal } from "@/server/intake/apply-proposal";
import { applyMemberChange } from "@/server/intake/appliers/apply-member-change";
import { createAgentProposal } from "@/server/mcp/propose";
import { changeMemberRoleProposalTool } from "@/server/mcp/tools/change-member-role-proposal";
import { inviteMemberProposalTool } from "@/server/mcp/tools/invite-member-proposal";
import { reactivateMemberProposalTool } from "@/server/mcp/tools/reactivate-member-proposal";
import { suspendMemberProposalTool } from "@/server/mcp/tools/suspend-member-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const USERS_CREATE_UPDATE: [string, PermissionAction][] = [["users", "CREATE"], ["users", "UPDATE"]];
// What an approver needs in the inbox before the change's own permission is even looked at.
const INBOX: [string, PermissionAction][] = [["intake", "READ"], ["intake", "APPROVE"]];

// A workspace with the people and roles the tests need. Everyone here is made up.
async function setUp() {
  const ws = await makeWorkspace("mcp-members");
  // The one Admin, so suspending them trips the last-Admin rule.
  const admin = await db.role.create({ data: { workspaceId: ws.id, name: "Admin", description: "Test", isSystem: true }, select: { id: true } });
  const adminUser = await makeUser({ name: "Halim Osman" });
  await makeMembership(adminUser.id, ws.id, admin.id);
  const lead = await makeRole(ws.id, USERS_CREATE_UPDATE);
  const creator = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(creator.id, ws.id, lead.id);
  const ops = await makeRole(ws.id, USERS_CREATE_UPDATE);
  const approverUser = await makeUser({ name: "Daniel Ong" });
  await makeMembership(approverUser.id, ws.id, ops.id);
  // An Admin-like approver: it holds the mcp grant too, so only the apply-time rule can stop a change to an mcp role.
  const bigRole = await makeRole(ws.id, [...USERS_CREATE_UPDATE, ...INBOX, ["mcp", "UPDATE"]]);
  const bigUser = await makeUser({ name: "Zainab Karim" });
  await makeMembership(bigUser.id, ws.id, bigRole.id);
  const updateOnly = await makeRole(ws.id, [["users", "UPDATE"], ...INBOX]);
  const weakUser = await makeUser({ name: "Priya Raman" });
  await makeMembership(weakUser.id, ws.id, updateOnly.id);
  const readOnly = await makeRole(ws.id, [["users", "READ"], ...INBOX]);
  const readOnlyUser = await makeUser({ name: "Farid Anuar" });
  await makeMembership(readOnlyUser.id, ws.id, readOnly.id);
  // Holds no grants, so approving a change to it needs no extra grants from the approver.
  const clerk = await makeRole(ws.id, []);
  const mcp = await makeRole(ws.id, [["mcp", "UPDATE"]]);
  // Starts with no grants; a test gives it an mcp grant after a proposal was made.
  const growing = await makeRole(ws.id, []);
  const agent: Ctx = { ...personCtx(creator.id, ws.id, lead.id), actor: "agent", channel: "mcp", actorName: "Score connection" };
  return {
    workspaceId: ws.id,
    agent,
    creatorId: creator.id,
    adminUserId: adminUser.id,
    approver: personCtx(approverUser.id, ws.id, ops.id),
    bigApprover: personCtx(bigUser.id, ws.id, bigRole.id),
    weak: personCtx(weakUser.id, ws.id, updateOnly.id),
    readOnly: personCtx(readOnlyUser.id, ws.id, readOnly.id),
    leadRoleId: lead.id,
    clerkRoleId: clerk.id,
    mcpRoleId: mcp.id,
    growingRoleId: growing.id,
  };
}

// A made-up member with the clerk role (no grants) in the workspace.
async function makeClerk(s: Awaited<ReturnType<typeof setUp>>, name: string): Promise<string> {
  const user = await makeUser({ name });
  await makeMembership(user.id, s.workspaceId, s.clerkRoleId);
  return user.id;
}

async function membershipOf(workspaceId: string, userId: string) {
  return db.membership.findUnique({ where: { userId_workspaceId: { userId, workspaceId } }, select: { roleId: true, status: true } });
}

// Writes an agent proposal directly (so tests can forge fields the tool would refuse), accepts every field, and returns what apply reads.
async function forge(s: Awaited<ReturnType<typeof setUp>>, changes: Prisma.InputJsonObject, fields: { fieldKey: string; label: string; incomingValue: Prisma.InputJsonValue }[]) {
  const { proposalId } = await createAgentProposal(s.agent, { resource: "users", title: "Forged", summary: "Forged", changes, fields });
  await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "ACCEPTED" } });
  const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
  const accepted = await db.proposalField.findMany({ where: { proposalId, decision: "ACCEPTED" } });
  return { proposal, accepted, proposalId };
}

// Accepts the forged proposal's fields (done by forge) and applies it through the real applyProposal. A refused item stays PENDING.
async function applyThroughInbox(ctx: Ctx, proposalId: string): Promise<void> {
  await applyProposal(ctx, { proposalId });
}
const proposalStatus = async (id: string) => (await db.proposal.findUniqueOrThrow({ where: { id } })).status;

// Accepts every field of a tool's proposal and applies it as the approver.
async function approve(s: Awaited<ReturnType<typeof setUp>>, proposalId: string, ctx = s.approver) {
  await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "ACCEPTED" } });
  const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
  const accepted = await db.proposalField.findMany({ where: { proposalId, decision: "ACCEPTED" } });
  await applyMemberChange(ctx, proposal, accepted);
}

const suspendFields = (name: string) => [{ fieldKey: "member.status", label: "Access of " + name, incomingValue: "SUSPENDED" }];

let s: Awaited<ReturnType<typeof setUp>>;

beforeAll(async () => {
  s = await setUp();
});

afterAll(async () => {
  await deleteTestWorkspace(db, s.workspaceId);
});

describe("proposal refusals (the tool checks before anything is written)", () => {
  it("refuses a change to the person who made the agent's token", async () => {
    await expect(suspendMemberProposalTool.run(s.agent, { memberId: s.creatorId })).rejects.toBeInstanceOf(PermissionError);
    await expect(changeMemberRoleProposalTool.run(s.agent, { memberId: s.creatorId, roleId: s.clerkRoleId })).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses an invite or a role change to a role that can manage MCP tools", async () => {
    const email = "mcp-invite-" + uniqueSuffix() + "@example.test";
    await expect(inviteMemberProposalTool.run(s.agent, { name: "Nadia Yusof", email, roleId: s.mcpRoleId })).rejects.toThrow(/MCP tools or agents/);
    const clerkId = await makeClerk(s, "Ravi Kumar");
    await expect(changeMemberRoleProposalTool.run(s.agent, { memberId: clerkId, roleId: s.mcpRoleId })).rejects.toThrow(/MCP tools or agents/);
  });

  it("refuses to suspend the last Admin", async () => {
    await expect(suspendMemberProposalTool.run(s.agent, { memberId: s.adminUserId })).rejects.toBeInstanceOf(ConflictError);
    expect((await membershipOf(s.workspaceId, s.adminUserId))?.status).toBe("ACTIVE");
  });

  it("stores the creator on the server and leaves the team unchanged until a person approves", async () => {
    const clerkId = await makeClerk(s, "Lydia Chong");
    const { proposalId } = await suspendMemberProposalTool.run(s.agent, { memberId: clerkId }) as { proposalId: string };
    const proposal = await db.proposal.findUniqueOrThrow({ where: { id: proposalId } });
    expect(proposal.status).toBe("PENDING");
    expect(proposal.changes).toMatchObject({ op: "suspendMember", requestedByUserId: s.creatorId, userId: clerkId });
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("ACTIVE");
  });
});

describe("apply refusals (the same rules run again, on forged proposals)", () => {
  it("refuses a forged change to the creator", async () => {
    const { proposal, accepted } = await forge(s, { op: "suspendMember", requestedByUserId: s.creatorId, userId: s.creatorId }, suspendFields("Mei Ling Tan"));
    await expect(applyMemberChange(s.approver, proposal, accepted)).rejects.toBeInstanceOf(PermissionError);
    expect((await membershipOf(s.workspaceId, s.creatorId))?.status).toBe("ACTIVE");
  });

  it("refuses a forged suspension of the last Admin", async () => {
    const { proposal, accepted } = await forge(s, { op: "suspendMember", requestedByUserId: s.creatorId, userId: s.adminUserId }, suspendFields("Halim Osman"));
    await expect(applyMemberChange(s.approver, proposal, accepted)).rejects.toBeInstanceOf(ConflictError);
    expect((await membershipOf(s.workspaceId, s.adminUserId))?.status).toBe("ACTIVE");
  });

  // The approver here holds the mcp grant, like an Admin, so only the apply-time rule can refuse. A weaker approver would be stopped
  // earlier by the invite service itself, which would hide a missing check.
  it("refuses a forged invite to a role with an MCP grant, even for an approver who holds that grant", async () => {
    const email = "forged-invite-" + uniqueSuffix() + "@example.test";
    const { proposalId } = await forge(
      s,
      { op: "inviteMember", requestedByUserId: s.creatorId, roleId: s.mcpRoleId },
      [
        { fieldKey: "member.inviteName", label: "Name", incomingValue: "Tariq Hassan" },
        { fieldKey: "member.inviteEmail", label: "Email", incomingValue: email },
        { fieldKey: "member.role", label: "Role", incomingValue: "Forged" },
      ],
    );
    await expect(applyThroughInbox(s.bigApprover, proposalId)).rejects.toThrow(/MCP tools or agents/);
    expect(await db.user.count({ where: { email } })).toBe(0);
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });

  it("refuses a forged change of role to an mcp role, even for an approver who holds that grant", async () => {
    const clerkId = await makeClerk(s, "Hana Ismail");
    const { proposalId } = await forge(
      s,
      { op: "changeMemberRole", requestedByUserId: s.creatorId, userId: clerkId, roleId: s.mcpRoleId, fromRoleId: s.clerkRoleId },
      [{ fieldKey: "member.role", label: "Role", incomingValue: "Forged" }],
    );
    await expect(applyThroughInbox(s.bigApprover, proposalId)).rejects.toThrow(/MCP tools or agents/);
    expect((await membershipOf(s.workspaceId, clerkId))?.roleId).toBe(s.clerkRoleId);
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });

  it("refuses when the role gained an mcp grant after the proposal was made", async () => {
    const clerkId = await makeClerk(s, "Imran Shah");
    const { proposalId } = (await changeMemberRoleProposalTool.run(s.agent, { memberId: clerkId, roleId: s.growingRoleId })) as { proposalId: string };
    await db.role.update({ where: { id: s.growingRoleId }, data: { permissions: { create: [{ resource: "mcp", action: "UPDATE" }] } } });
    await db.proposalField.updateMany({ where: { proposalId }, data: { decision: "ACCEPTED" } });
    await expect(applyThroughInbox(s.bigApprover, proposalId)).rejects.toThrow(/MCP tools or agents/);
    expect((await membershipOf(s.workspaceId, clerkId))?.roleId).toBe(s.clerkRoleId);
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });

  it("refuses a change with no requester on record", async () => {
    const clerkId = await makeClerk(s, "Gan Wei Jie");
    const { proposal, accepted } = await forge(s, { op: "suspendMember", userId: clerkId }, suspendFields("Gan Wei Jie"));
    await expect(applyMemberChange(s.approver, proposal, accepted)).rejects.toBeInstanceOf(AppError);
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("ACTIVE");
  });
});

describe("approver permission (checked up front, as the approving person)", () => {
  it("refuses an invite when the approver lacks users create, and creates no account", async () => {
    const email = "no-create-" + uniqueSuffix() + "@example.test";
    const { proposalId } = await forge(
      s,
      { op: "inviteMember", requestedByUserId: s.creatorId, roleId: s.clerkRoleId },
      [
        { fieldKey: "member.inviteName", label: "Name", incomingValue: "Sofia Lim" },
        { fieldKey: "member.inviteEmail", label: "Email", incomingValue: email },
        { fieldKey: "member.role", label: "Role", incomingValue: "Clerk" },
      ],
    );
    await expect(applyThroughInbox(s.weak, proposalId)).rejects.toThrow(/Approving this needs the users create permission/);
    expect(await db.user.count({ where: { email } })).toBe(0);
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });

  it("refuses a suspension when the approver lacks users update, and the person keeps their access", async () => {
    const clerkId = await makeClerk(s, "Wong Mei Yee");
    const { proposalId } = await forge(s, { op: "suspendMember", requestedByUserId: s.creatorId, userId: clerkId }, suspendFields("Wong Mei Yee"));
    await expect(applyThroughInbox(s.readOnly, proposalId)).rejects.toThrow(/Approving this needs the users update permission/);
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("ACTIVE");
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });
});

describe("happy paths, approved as a person", () => {
  it("invites a new person with the role on the proposal", async () => {
    const email = "invite-" + uniqueSuffix() + "@example.test";
    const { proposalId } = await inviteMemberProposalTool.run(s.agent, { name: "Aisha Rahman", email, roleId: s.clerkRoleId }) as { proposalId: string };
    await approve(s, proposalId);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect((await membershipOf(s.workspaceId, user.id))?.roleId).toBe(s.clerkRoleId);
  });

  it("changes a role, and refuses when the role has moved on since the proposal", async () => {
    const clerkId = await makeClerk(s, "Teo Boon Hock");
    const { proposalId } = await changeMemberRoleProposalTool.run(s.agent, { memberId: clerkId, roleId: s.leadRoleId }) as { proposalId: string };
    await approve(s, proposalId);
    expect((await membershipOf(s.workspaceId, clerkId))?.roleId).toBe(s.leadRoleId);

    const staleId = await makeClerk(s, "Ong Kai Wen");
    const { proposalId: staleProposal } = await changeMemberRoleProposalTool.run(s.agent, { memberId: staleId, roleId: s.leadRoleId }) as { proposalId: string };
    await db.membership.update({ where: { userId_workspaceId: { userId: staleId, workspaceId: s.workspaceId } }, data: { roleId: s.mcpRoleId } });
    await expect(approve(s, staleProposal)).rejects.toBeInstanceOf(ConflictError);
    expect((await membershipOf(s.workspaceId, staleId))?.roleId).toBe(s.mcpRoleId);
  });

  it("suspends and then reactivates a person, as the approver", async () => {
    const clerkId = await makeClerk(s, "Chua Hui Min");
    const { proposalId: suspendId } = await suspendMemberProposalTool.run(s.agent, { memberId: clerkId }) as { proposalId: string };
    await approve(s, suspendId);
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("SUSPENDED");

    const { proposalId: reactivateId } = await reactivateMemberProposalTool.run(s.agent, { memberId: clerkId }) as { proposalId: string };
    await approve(s, reactivateId);
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("ACTIVE");
  });

  it("refuses a suspension of a person who is already suspended, at the tool", async () => {
    const clerkId = await makeClerk(s, "Lee Hong Seng");
    await db.membership.update({ where: { userId_workspaceId: { userId: clerkId, workspaceId: s.workspaceId } }, data: { status: "SUSPENDED" } });
    await expect(suspendMemberProposalTool.run(s.agent, { memberId: clerkId })).rejects.toBeInstanceOf(ValidationError);
  });

  it("shows the role in the reactivation label", async () => {
    const clerkId = await makeClerk(s, "Noor Aziz");
    await db.membership.update({ where: { userId_workspaceId: { userId: clerkId, workspaceId: s.workspaceId } }, data: { status: "SUSPENDED" } });
    const { proposalId } = (await reactivateMemberProposalTool.run(s.agent, { memberId: clerkId })) as { proposalId: string };
    const field = await db.proposalField.findFirstOrThrow({ where: { proposalId } });
    expect(field.label).toMatch(/^Reactivate Noor Aziz \(.+\)$/);
  });

  it("refuses to bring back a suspended person whose role holds an mcp grant, at the tool and at apply", async () => {
    const user = await makeUser({ name: "Rashid Omar" });
    await makeMembership(user.id, s.workspaceId, s.mcpRoleId);
    await db.membership.update({ where: { userId_workspaceId: { userId: user.id, workspaceId: s.workspaceId } }, data: { status: "SUSPENDED" } });
    await expect(reactivateMemberProposalTool.run(s.agent, { memberId: user.id })).rejects.toThrow(/MCP tools or agents/);
    const { proposalId } = await forge(s, { op: "reactivateMember", requestedByUserId: s.creatorId, userId: user.id }, [
      { fieldKey: "member.status", label: "Reactivate Rashid Omar", incomingValue: "ACTIVE" },
    ]);
    await expect(applyThroughInbox(s.bigApprover, proposalId)).rejects.toThrow(/MCP tools or agents/);
    expect((await membershipOf(s.workspaceId, user.id))?.status).toBe("SUSPENDED");
    expect(await proposalStatus(proposalId)).toBe("PENDING");
  });

  it("refuses to reactivate a disabled account, at the tool and at apply, and leaves the account disabled", async () => {
    const clerkId = await makeClerk(s, "Salmah Yusof");
    await db.membership.update({ where: { userId_workspaceId: { userId: clerkId, workspaceId: s.workspaceId } }, data: { status: "SUSPENDED" } });
    await db.user.update({ where: { id: clerkId }, data: { status: "DISABLED" } });
    await expect(reactivateMemberProposalTool.run(s.agent, { memberId: clerkId })).rejects.toThrow(/Only a suspended person/);
    const { proposalId } = await forge(s, { op: "reactivateMember", requestedByUserId: s.creatorId, userId: clerkId }, [
      { fieldKey: "member.status", label: "Reactivate Salmah Yusof", incomingValue: "ACTIVE" },
    ]);
    await expect(applyThroughInbox(s.bigApprover, proposalId)).rejects.toThrow(/Only a suspended person/);
    expect((await db.user.findUniqueOrThrow({ where: { id: clerkId } })).status).toBe("DISABLED");
    expect((await membershipOf(s.workspaceId, clerkId))?.status).toBe("SUSPENDED");
  });
});
