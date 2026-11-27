import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { listCompanies } from "@/server/companies/list-companies";
import { listRecentCompanies } from "@/server/companies/list-recent-companies";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { getSignatureSpecimen } from "@/server/profile/get-signature-specimen";
import { removeSignatureSpecimen } from "@/server/profile/remove-signature-specimen";
import { saveSignatureSpecimen } from "@/server/profile/save-signature-specimen";
import { declinedEnvelopeNotices } from "@/server/shell/declined-envelope-notices";
import { listNotifications } from "@/server/shell/list-notifications";
import { overdueDeadlineNotices } from "@/server/shell/overdue-deadline-notices";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["intake", "READ"],
  ["intake", "APPROVE"],
];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

function pngDataUrl(): string {
  const pixels = new Uint8Array(40 * 20 * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels.set([24, 24, 27, 255], i);
  return "data:image/png;base64," + Buffer.from(encodeRgbaPng(40, 20, pixels)).toString("base64");
}

describe("signature specimen", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("saves, replaces and removes the person's own signature and initials", async () => {
    const { ctx } = await tenant("spec-own");
    expect((await getSignatureSpecimen(ctx)).signature).toBeNull();
    await saveSignatureSpecimen(ctx, { kind: "signature", dataUrl: pngDataUrl() });
    await saveSignatureSpecimen(ctx, { kind: "initials", dataUrl: pngDataUrl() });
    const saved = await getSignatureSpecimen(ctx);
    expect(saved.signature).toMatch(/^data:image\/png;base64,/);
    expect(saved.initials).toMatch(/^data:image\/png;base64,/);
    const firstRow = await db.signatureSpecimen.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId } });
    await saveSignatureSpecimen(ctx, { kind: "signature", dataUrl: pngDataUrl() });
    const replaced = await db.signatureSpecimen.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId } });
    expect(replaced.signatureFileId).not.toBe(firstRow.signatureFileId);
    expect(await db.storedFile.count({ where: { id: firstRow.signatureFileId ?? "" } })).toBe(0);
    expect((await removeSignatureSpecimen(ctx, { kind: "signature" })).removed).toBe(true);
    const after = await getSignatureSpecimen(ctx);
    expect(after.signature).toBeNull();
    expect(after.initials).not.toBeNull();
    const audits = await db.auditLog.findMany({ where: { workspaceId: ctx.workspaceId, resource: "signature-specimen" } });
    expect(audits).toHaveLength(4);
  });

  it("refuses anything that is not a PNG, and refuses agents", async () => {
    const { ctx } = await tenant("spec-bad");
    await expect(saveSignatureSpecimen(ctx, { kind: "signature", dataUrl: "data:image/png;base64,AAAA" })).rejects.toBeInstanceOf(ValidationError);
    await expect(saveSignatureSpecimen(ctx, { kind: "pen", dataUrl: pngDataUrl() })).rejects.toBeInstanceOf(ValidationError);
    const agent = { ...ctx, actor: "agent" as const };
    await expect(saveSignatureSpecimen(agent, { kind: "signature", dataUrl: pngDataUrl() })).rejects.toBeInstanceOf(PermissionError);
  });

  it("keeps each person's specimen to themselves", async () => {
    const { ws, ctx } = await tenant("spec-two");
    const role = await makeRole(ws.id, GRANTS);
    const other = await makeUser({ name: "Daniel Chua" });
    await makeMembership(other.id, ws.id, role.id);
    const otherCtx = personCtx(other.id, ws.id, role.id);
    await saveSignatureSpecimen(ctx, { kind: "signature", dataUrl: pngDataUrl() });
    expect((await getSignatureSpecimen(otherCtx)).signature).toBeNull();
  });
});

describe("sidebar companies and the list columns", () => {
  it("lists the eight most recent companies and keeps a picked one that is older", async () => {
    const { ctx } = await tenant("recent-co");
    const first = await createCompany(ctx, { uen: "202600001A", name: "Kopi Lane Holdings" });
    for (let i = 2; i <= 10; i++) await createCompany(ctx, { uen: "2026000" + String(i).padStart(2, "0") + "A", name: "Harbourline Logistics " + i });
    const plain = await listRecentCompanies(ctx, null);
    expect(plain.companies).toHaveLength(8);
    expect(plain.currentId).toBeNull();
    expect(plain.companies.some((row) => row.id === first.id)).toBe(false);
    const picked = await listRecentCompanies(ctx, first.id);
    expect(picked.companies).toHaveLength(9);
    expect(picked.currentId).toBe(first.id);
    const stale = await listRecentCompanies(ctx, "clnotthere0000000000000");
    expect(stale.currentId).toBeNull();
  });

  it("returns the type and the officer and shareholder counts in the list", async () => {
    const { ctx } = await tenant("list-cols");
    await createCompany(ctx, { uen: "202600001A", name: "Kopi Lane Holdings" });
    const { rows } = await listCompanies(ctx, {});
    expect(rows[0]).toMatchObject({ uen: "202600001A", entityType: "PRIVATE_LIMITED", officerCount: 0, shareholderCount: 0 });
  });
});

describe("the bell", () => {
  it("shows a pending approval line to someone who can approve, and stays quiet without it", async () => {
    const { ws, ctx } = await tenant("bell-approve");
    await db.proposal.create({
      data: { workspaceId: ws.id, source: "FORM", sourceName: "Client form", resource: "companies", changes: {} },
    });
    const items = await listNotifications(ctx);
    expect(items.map((item) => item.id)).toContain("approvals");
    expect(items.length).toBeLessThanOrEqual(10);
    const readOnly = await makeRole(ws.id, [["companies", "READ"]]);
    const viewer = await makeUser({ name: "Priya Raman" });
    await makeMembership(viewer.id, ws.id, readOnly.id);
    expect(await listNotifications(personCtx(viewer.id, ws.id, readOnly.id))).toEqual([]);
  });
});

describe("the bell's other sources", () => {
  it("lists a recently declined envelope and runs the overdue filings count", async () => {
    const ws = await makeWorkspace("bell-sources");
    const role = await makeRole(ws.id, [["deadlines", "READ"], ["esigning", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    await db.esigningEnvelope.create({
      data: { workspaceId: ws.id, createdById: user.id, title: "Appointment of Corp Sec", status: "DECLINED", certificateId: "cert-bell-" + ws.id },
    });
    const declined = await declinedEnvelopeNotices(ctx);
    expect(declined).toHaveLength(1);
    expect(declined[0]?.title).toBe("A signer declined an envelope");
    expect(await overdueDeadlineNotices(ctx)).toEqual([]);
    const all = await listNotifications(ctx);
    expect(all.map((item) => item.title)).toContain("A signer declined an envelope");
  });
});
