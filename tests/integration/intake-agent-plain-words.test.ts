import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { loadPendingProposals } from "@/server/home/load-pending-proposals";
import { loadRefParts } from "@/server/intake/agent-proposal/load-ref-parts";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { listIntakeItemsForAgents } from "@/server/intake/list-intake-items-for-agents";
import { createTask } from "@/server/tasks/create-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let other: Awaited<ReturnType<typeof makeVaultUser>>;
// May read the inbox but no companies.
let clerk: Ctx;

const rowsOf = (item: Awaited<ReturnType<typeof getIntakeItem>>) => Object.fromEntries(item!.lines.map((line) => [line.label, line.parts]));
const proposeTask = async (input: object) => (await createTask({ ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" }, input)) as { proposalId: string };

beforeAll(async () => {
  staff = await makeVaultUser("intake-words", [["tasks", "CREATE"], ["intake", "READ"], ["companies", "READ"], ["esigning", "READ"]]);
  other = await makeVaultUser("intake-words-other", [["intake", "READ"]]);
  const role = await makeRole(staff.workspaceId, [["intake", "READ"]]);
  const user = await makeUser({ name: "ZZ UX TEST Clerk" });
  await makeMembership(user.id, staff.workspaceId, role.id);
  clerk = personCtx(user.id, staff.workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, other.workspaceId);
});

describe("an agent's task in the intake inbox", () => {
  it("names the task, the company and the owner, for a person who may see them", async () => {
    const { proposalId } = await proposeTask({ title: "Hold the FY2025 AGM", companyId: staff.company.id, ownerId: staff.userId, dueDate: "2026-12-31", priority: "MEDIUM" });
    const item = await getIntakeItem(staff.ctx, { proposalId });
    const company = { text: staff.company.name, href: "/companies/" + staff.company.id };
    expect(item).toMatchObject({ title: "New task: Hold the FY2025 AGM", about: company, companyName: staff.company.name });
    const rows = rowsOf(item);
    expect(Object.keys(rows)).toEqual(["Company", "Owner", "Priority", "Due date"]);
    expect(rows).toMatchObject({ Company: [company], Priority: [{ text: "Medium" }], "Due date": [{ text: "31 Dec 2026" }] });
    expect(JSON.stringify(rows.Owner)).not.toContain(staff.userId);
    const listed = (await listIntakeItems(staff.ctx)).items.find((row) => row.id === proposalId);
    expect(listed).toMatchObject({ title: "New task: Hold the FY2025 AGM", about: staff.company.name, fieldCount: 0 });
  });

  it("gives no name to a person who may not read companies", async () => {
    const { proposalId } = await proposeTask({ title: "ZZ UX TEST rights", companyId: staff.company.id });
    const item = await getIntakeItem(clerk, { proposalId });
    expect(item!.about).toEqual({ text: "A company you do not have access to", href: null });
    const list = await listIntakeItems(clerk);
    expect(JSON.stringify([item, list])).not.toContain(staff.company.name);
  });

  it("says a record of another workspace, or one that is gone, is no longer there", async () => {
    const { proposalId } = await proposeTask({ title: "ZZ UX TEST foreign", companyId: other.company.id });
    const item = await getIntakeItem(staff.ctx, { proposalId });
    expect(item!.about).toEqual({ text: "A company that is no longer there", href: null });
    expect(JSON.stringify(item!.lines)).not.toContain(other.company.name);
  });

  it("keeps the name from that person also when a form about the same company is on the page", async () => {
    const own = { workspaceId: staff.workspaceId, companyId: staff.company.id, resource: "tasks", changes: { op: "createTask", title: "ZZ UX TEST beside a form", companyId: staff.company.id } };
    const agent = await db.proposal.create({ data: { ...own, source: "AGENT", sourceKind: "AGENT", sourceName: "Score" } });
    const form = await db.proposal.create({ data: { ...own, source: "FORM", sourceKind: "FORM", sourceName: "Form", resource: "companies", changes: {}, title: "ZZ UX TEST form" } });
    const { items } = await listIntakeItems(clerk);
    expect(items.find((row) => row.id === form.id)).toMatchObject({ kind: "FORM", companyName: staff.company.name });
    expect(items.find((row) => row.id === agent.id)).toMatchObject({ kind: "AGENT", companyName: null, about: "A company you do not have access to" });
    expect((await listIntakeItems(staff.ctx)).items.find((row) => row.id === agent.id)).toMatchObject({ companyName: staff.company.name });
  });

  it("gives an agent that lists the inbox the old title and fields, and nothing it needs other rights for", async () => {
    const { proposalId } = await proposeTask({ title: "ZZ UX TEST only for people", internal: true });
    const listed = (await listIntakeItemsForAgents({ ...clerk, actor: "agent", channel: "mcp" })).items.find((row) => row.id === proposalId)!;
    expect(listed).toMatchObject({ title: "Tasks change", companyName: null, fieldCount: 0 });
    expect(Object.keys(listed).sort()).toEqual(["companyName", "createdAt", "fieldCount", "id", "kind", "linkedByAutomation", "resource", "sourceName", "title"]);
  });

  it("does not name or link an envelope that was discarded", async () => {
    const make = (deletedAt: Date | null) =>
      db.esigningEnvelope.create({ data: { workspaceId: staff.workspaceId, createdById: staff.userId, title: "ZZ UX TEST letter", status: "DRAFT", certificateId: "words-" + Math.random().toString(36).slice(2), deletedAt } });
    const [live, gone] = [await make(null), await make(new Date())];
    const partOf = await loadRefParts(staff.ctx, [live, gone].map(({ id }) => ({ kind: "envelope" as const, id })));
    expect(partOf({ kind: "envelope", id: live.id })).toEqual({ text: "ZZ UX TEST letter", href: "/documents/esigning/" + live.id });
    expect(partOf({ kind: "envelope", id: gone.id })).toEqual({ text: "An envelope that is no longer there", href: null });
    expect((await loadRefParts(clerk, [{ kind: "envelope", id: live.id }]))({ kind: "envelope", id: live.id }).text).toBe("An envelope you do not have access to");
  });

  it("names an agent's company on Home only to a person who may read companies", async () => {
    const role = await makeRole(staff.workspaceId, [["intake", "READ"], ["intake", "APPROVE"]]);
    const user = await makeUser({ name: "ZZ UX TEST Approver" });
    await makeMembership(user.id, staff.workspaceId, role.id);
    const reader = await makeRole(staff.workspaceId, [["intake", "READ"], ["intake", "APPROVE"], ["companies", "READ"]]);
    const second = await makeUser({ name: "ZZ UX TEST Reader" });
    await makeMembership(second.id, staff.workspaceId, reader.id);
    // The oldest comes first on Home.
    const row = await db.proposal.create({
      data: { workspaceId: staff.workspaceId, companyId: staff.company.id, source: "SCORE", sourceKind: "AGENT", sourceName: "Score", resource: "tasks", changes: { op: "createTask", title: "ZZ UX TEST on Home" }, createdAt: new Date("2020-01-01T00:00:00Z") },
    });
    const onHome = async (ctx: Ctx) => (await loadPendingProposals(ctx)).items.find((item) => item.id === "proposal-" + row.id);
    expect(await onHome(personCtx(user.id, staff.workspaceId, role.id))).toMatchObject({ companyId: staff.company.id, companyName: null });
    expect(await onHome(personCtx(second.id, staff.workspaceId, reader.id))).toMatchObject({ companyName: staff.company.name });
  });
});
