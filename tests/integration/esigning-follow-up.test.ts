import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const DAY_MS = 24 * 60 * 60 * 1000;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let sentId: string;

beforeAll(async () => {
  staff = await makeVaultUser("esign-follow-up", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
  ]);
  const { workspaceId, userId } = staff;
  const sent = await db.esigningEnvelope.create({
    data: { workspaceId, createdById: userId, title: "Follow-up pack", status: "SENT", signingOrder: "SEQUENTIAL", certificateId: generateCertificateId() },
  });
  sentId = sent.id;
  const first = await db.esigningEnvelopeRecipient.create({
    data: { workspaceId, envelopeId: sentId, type: "SIGNER", name: "Ken Lim", colorTag: "blue", signingOrder: 1, status: "VIEWED" },
  });
  await db.esigningEnvelopeRecipient.create({
    data: { workspaceId, envelopeId: sentId, type: "SIGNER", name: "Priya Nair", colorTag: "blue", signingOrder: 2 },
  });
  await db.esigningEnvelopeEvent.create({ data: { workspaceId, envelopeId: sentId, action: "SENT", createdAt: new Date(Date.now() - 2 * DAY_MS) } });
  await db.esigningEnvelopeEvent.create({
    data: { workspaceId, envelopeId: sentId, recipientId: first.id, action: "VIEWED", createdAt: new Date(Date.now() - DAY_MS) },
  });
  for (const [title, completedAt] of [
    // Created in the opposite order to their completion, so the newest-created-first order cannot pass for the sort.
    ["Newer done", "2026-12-05T02:00:00Z"],
    ["Older done", "2026-12-01T02:00:00Z"],
  ] as const) {
    await db.esigningEnvelope.create({
      data: { workspaceId, createdById: userId, title, status: "COMPLETED", completedAt: new Date(completedAt), certificateId: generateCertificateId() },
    });
  }
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("e-signing list follow-up", () => {
  it("gives the next signer, the latest activity and both signer names for an open envelope", async () => {
    const result = await listEnvelopes(staff.ctx, {}, { followUp: true });
    const row = result.rows.find((item) => item.id === sentId);
    expect(row?.followUp?.next).toEqual({ kind: "next", signers: [{ name: "Ken Lim", opened: true }] });
    expect(row?.followUp?.lastActivity?.action).toBe("VIEWED");
    expect(row?.followUp?.lastActivity?.name).toBe("Ken Lim");
    expect(row?.followUp?.signerNames).toEqual(["Ken Lim", "Priya Nair"]);
  });

  it("gives no signer names without the option, so the agent tool never sees them", async () => {
    const result = await listEnvelopes(staff.ctx, {});
    const json = JSON.stringify(result);
    expect(json.includes("Ken Lim")).toBe(false);
    expect(json.includes("Priya Nair")).toBe(false);
  });

  it("sorts the completed envelopes by completion, newest first", async () => {
    const result = await listEnvelopes(staff.ctx, { status: "done", sort: { key: "completedAt", dir: "desc" } });
    expect(result.rows.map((row) => row.title)).toEqual(["Newer done", "Older done"]);
  });
});
