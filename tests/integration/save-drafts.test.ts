import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { claimWizardDraft } from "@/server/generation/drafts/claim-wizard-draft";
import { deleteWizardDraft } from "@/server/generation/drafts/delete-wizard-draft";
import { discardWizardDrafts } from "@/server/generation/drafts/discard-wizard-drafts";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { listWizardDrafts } from "@/server/generation/drafts/list-wizard-drafts";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { discardPartialDraft } from "@/server/templates/discard-partial-draft";
import { getPartial } from "@/server/templates/get-partial";
import { getPartialDraft } from "@/server/templates/get-partial-draft";
import { loadPartialMap } from "@/server/templates/load-partial-map";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["generation", "CREATE"],
  ["generation", "READ"],
  ["templates", "CREATE"],
  ["templates", "READ"],
  ["partials", "CREATE"],
  ["partials", "READ"],
  ["partials", "UPDATE"],
];

const doc = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

async function auditActions(workspaceId: string, resource: string) {
  const rows = await db.auditLog.findMany({ where: { workspaceId, resource }, orderBy: { at: "asc" }, select: { action: true } });
  return rows.map((row) => row.action);
}

describe("generate wizard drafts (integration)", () => {
  it("saves, updates, resumes and deletes a draft, with audit entries", async () => {
    const user = await makeVaultUser("wizard-draft", GRANTS);
    const template = (await createTemplate(user.ctx, { name: "Board resolution", category: "RESOLUTION", pageSize: "A4", contentJson: doc("Hello") })).value;
    const state = { step: 3, templateIds: [template.id], companyIds: [user.company.id], category: "All", query: "", masterValues: { "meeting.date": "27 Nov 2026" } };
    const saved = await saveWizardDraft(user.ctx, { state });
    expect(saved.title).toBe("Board resolution for 1 company");
    const again = await saveWizardDraft(user.ctx, { id: saved.id, state: { ...state, step: 4 } });
    expect(again.id).toBe(saved.id);
    expect(await db.generationWizardDraft.count({ where: { workspaceId: user.workspaceId } })).toBe(1);
    const resumed = await getWizardDraft(user.ctx, saved.id);
    expect(resumed.state.step).toBe(4);
    expect(resumed.state.masterValues["meeting.date"]).toBe("27 Nov 2026");
    await deleteWizardDraft(user.ctx, saved.id);
    await expect(getWizardDraft(user.ctx, saved.id)).rejects.toBeInstanceOf(NotFoundError);
    expect(await auditActions(user.workspaceId, "generation")).toEqual(["WIZARD_DRAFT_SAVED", "WIZARD_DRAFT_UPDATED", "WIZARD_DRAFT_DELETED"]);
  });

  it("discards several drafts at once: only the person's own, each told apart", async () => {
    const user = await makeVaultUser("wizard-draft-bulk", GRANTS);
    const other = await makeUser({ name: "ZZ UX TEST Other" });
    const otherRole = await makeRole(user.workspaceId, GRANTS);
    await makeMembership(other.id, user.workspaceId, otherRole.id);
    const state = { step: 1, templateIds: ["zz"], companyIds: [user.company.id], category: "All", query: "", masterValues: {} };
    const [a, b, kept] = [await saveWizardDraft(user.ctx, { state }), await saveWizardDraft(user.ctx, { state }), await saveWizardDraft(user.ctx, { state })];
    const theirs = await saveWizardDraft(personCtx(other.id, user.workspaceId, otherRole.id), { state });
    const outcomes = await discardWizardDrafts(user.ctx, [a.id, theirs.id, b.id, a.id]);
    expect(outcomes.map(({ id, outcome, reason }) => [id, outcome, reason])).toEqual([[a.id, "done", null], [theirs.id, "skipped", "already gone"], [b.id, "done", null]]);
    expect(outcomes[1]!.title).toBe("Unknown draft");
    const left = await db.generationWizardDraft.findMany({ where: { workspaceId: user.workspaceId }, select: { id: true } });
    expect(left.map((row) => row.id).sort()).toEqual([kept.id, theirs.id].sort());
    await expect(discardWizardDrafts(user.ctx, [])).rejects.toBeInstanceOf(ValidationError);
  });

  it("two windows on one draft: the one that is behind may not write over the other", async () => {
    const user = await makeVaultUser("wizard-draft-windows", GRANTS);
    const state = { step: 2, templateIds: ["zz"], companyIds: [user.company.id], category: "All", query: "", masterValues: {} };
    const saved = await saveWizardDraft(user.ctx, { state });
    const seenAt = (await getWizardDraft(user.ctx, saved.id)).savedAt;
    await new Promise((done) => setTimeout(done, 5));
    const first = await saveWizardDraft(user.ctx, { id: saved.id, seenAt, state: { ...state, masterValues: { note: "ZZ first window" } } });
    await expect(saveWizardDraft(user.ctx, { id: saved.id, seenAt, state: { ...state, masterValues: { note: "ZZ second window" } } })).rejects.toThrow(/changed in another window/);
    expect((await getWizardDraft(user.ctx, saved.id)).state.masterValues).toEqual({ note: "ZZ first window" });
    // It goes on saving while somebody types: that is told once, and again with another step.
    await saveWizardDraft(user.ctx, { id: saved.id, seenAt: first.updatedAt.toISOString(), state: { ...state, step: 3 } });
    expect(await auditActions(user.workspaceId, "generation")).toEqual(["WIZARD_DRAFT_SAVED", "WIZARD_DRAFT_UPDATED"]);
  });

  it("works out where the people of an older draft were found", async () => {
    const user = await makeVaultUser("wizard-draft-origins", GRANTS);
    const contact = async (fullName: string) => db.contact.create({ data: { workspaceId: user.workspaceId, contactType: "INDIVIDUAL", fullName } });
    const [left, found] = [await contact("ZZ Left"), await contact("ZZ Found")];
    const post = await db.companyOfficer.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "DIRECTOR", name: "ZZ Left", contactId: left.id } });
    const companyAnswers = { [user.company.id]: { a: { person: "contact:" + left.id }, b: { person: "contact:" + found.id }, c: { person: "officer:" + post.id }, d: { text: "ZZ Typed" } } };
    const saved = await saveWizardDraft(user.ctx, { state: { step: 3, templateIds: ["zz"], companyIds: [user.company.id], category: "All", query: "", masterValues: {}, companyAnswers } });
    await db.companyOfficer.update({ where: { id: post.id }, data: { isCurrent: false } });
    const own = (await getWizardDraft(user.ctx, saved.id)).state.companyAnswers[user.company.id]!;
    expect(own).toEqual({ a: { person: "contact:" + left.id, origin: "listed" }, b: { person: "contact:" + found.id }, c: { person: "officer:" + post.id, origin: "listed" }, d: { text: "ZZ Typed" } });
  });

  it("keeps drafts private to their owner and lists nothing that was typed in them", async () => {
    const owner = await makeVaultUser("wizard-draft-owner", GRANTS);
    const role = await makeRole(owner.workspaceId, GRANTS);
    const colleague = await makeUser({ name: "Arjun Nair" });
    await makeMembership(colleague.id, owner.workspaceId, role.id);
    const other = personCtx(colleague.id, owner.workspaceId, role.id);
    const state = { step: 3, templateIds: ["tpl-kept"], companyIds: [], category: "All", query: "", masterValues: { "signer.idNumber": "S1234567D", note: "Harbourline Logistics" } };
    const saved = await saveWizardDraft(owner.ctx, { state });
    const listed = await listWizardDrafts(owner.ctx);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ id: saved.id, status: "DRAFT", step: 3 });
    // Nothing that was typed is in the list, an ID number least of all.
    expect(JSON.stringify(listed)).not.toMatch(/S1234567D|Harbourline Logistics/);
    expect(await listWizardDrafts(other)).toEqual([]);
    await expect(getWizardDraft(other, saved.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(deleteWizardDraft(other, saved.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(saveWizardDraft(other, { id: saved.id, state })).rejects.toMatchObject({ kind: "gone" });
    // The audit entry never carries the typed values.
    const audit = await db.auditLog.findMany({ where: { workspaceId: owner.workspaceId, resource: "generation" } });
    expect(JSON.stringify(audit)).not.toContain("S1234567D");
  });

  it("needs the generation permission and valid input, and removes a draft once generated", async () => {
    const user = await makeVaultUser("wizard-draft-perm", [["generation", "READ"]]);
    const state = { step: 1, templateIds: ["tpl-kept"], companyIds: [], category: "All", query: "", masterValues: {} };
    await expect(saveWizardDraft(user.ctx, { state })).rejects.toBeInstanceOf(PermissionError);
    const full = await makeVaultUser("wizard-draft-full", GRANTS);
    await expect(saveWizardDraft(full.ctx, { state: { ...state, step: 9 } })).rejects.toBeInstanceOf(ValidationError);
    // A batch with no document in it is not worth saving, so no empty draft is made.
    await expect(saveWizardDraft(full.ctx, { state: { ...state, templateIds: [] } })).rejects.toThrow(/Add at least one template/);
    expect(await listWizardDrafts(full.ctx)).toEqual([]);
    const saved = await saveWizardDraft(full.ctx, { state });
    await db.$transaction((tx) => claimWizardDraft(tx as unknown as ScopedTx, full.ctx, { id: saved.id, seenAt: saved.updatedAt.toISOString() }, "zz-batch"));
    expect(await auditActions(full.workspaceId, "generation")).toContain("WIZARD_DRAFT_COMPLETED");
    expect(await listWizardDrafts(full.ctx)).toEqual([]);
  });
});

describe("template partial drafts (integration)", () => {
  const input = (text: string) => ({ name: "scope", displayName: "Scope of work", category: "AGREEMENT", contentJson: doc(text) });

  it("keeps a draft beside the published partial; publishing replaces it", async () => {
    const user = await makeVaultUser("partial-draft", GRANTS);
    const created = (await createPartial(user.ctx, input("Published wording."))).value;
    expect(await getPartialDraft(user.ctx, created.id)).toBeNull();
    await savePartialDraft(user.ctx, created.id, input("Draft wording."));
    await savePartialDraft(user.ctx, created.id, input("Newer draft wording."));
    expect(await db.templatePartialDraft.count({ where: { partialId: created.id } })).toBe(1);
    const draft = await getPartialDraft(user.ctx, created.id);
    expect(JSON.stringify(draft?.contentJson)).toContain("Newer draft wording.");
    // The published partial and what generation reads are unchanged.
    const published = await getPartial(user.ctx, created.id);
    expect(published.version).toBe(1);
    expect(published.content).toContain("Published wording.");
    const map = await loadPartialMap(user.ctx, ["scope"]);
    expect(JSON.stringify([...map.values()])).toContain("Published wording.");
    expect(JSON.stringify([...map.values()])).not.toContain("raft wording");
    await updatePartial(user.ctx, created.id, input("Final wording."));
    expect(await getPartialDraft(user.ctx, created.id)).toBeNull();
    expect((await getPartial(user.ctx, created.id)).version).toBe(2);
    expect(await auditActions(user.workspaceId, "partials")).toEqual(["PARTIAL_CREATED", "PARTIAL_DRAFT_SAVED", "PARTIAL_DRAFT_SAVED", "PARTIAL_UPDATED"]);
  });

  it("discards a draft and enforces permissions", async () => {
    const user = await makeVaultUser("partial-discard", GRANTS);
    const created = (await createPartial(user.ctx, input("Published wording."))).value;
    await expect(discardPartialDraft(user.ctx, created.id)).rejects.toBeInstanceOf(NotFoundError);
    await savePartialDraft(user.ctx, created.id, input("Draft wording."));
    await discardPartialDraft(user.ctx, created.id);
    expect(await getPartialDraft(user.ctx, created.id)).toBeNull();
    expect((await getPartial(user.ctx, created.id)).content).toContain("Published wording.");
    expect(await auditActions(user.workspaceId, "partials")).toContain("PARTIAL_DRAFT_DISCARDED");
    const reader = await makeVaultUser("partial-draft-reader", [["partials", "READ"]]);
    await expect(savePartialDraft(reader.ctx, created.id, input("x"))).rejects.toBeInstanceOf(PermissionError);
    await expect(discardPartialDraft(reader.ctx, created.id)).rejects.toBeInstanceOf(PermissionError);
  });
});
