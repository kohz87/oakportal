import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadClientLinkGreeting } from "@/app/(staff)/preview/_lib/load-client-link-greeting";
import type { ClientLinkItem } from "@/app/(staff)/preview/_lib/load-client-link-items";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const made: string[] = [];
const item = (key: string, kind: "sign" | "upload"): ClientLinkItem => ({ key, kind, title: "x", detail: "x", label: "x", href: "/x" });

afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});

describe("loadClientLinkGreeting", () => {
  it("greets the first signer still to sign, not a signer who has signed, was removed, or is only copied in", async () => {
    const user = await makeVaultUser("greeting-envelope", [["esigning", "READ"]]);
    made.push(user.workspaceId);
    const envelope = await db.esigningEnvelope.create({ data: { workspaceId: user.workspaceId, createdById: user.userId, title: "Resolutions", companyId: user.company.id, certificateId: "cert-" + randomBytes(5).toString("hex") } });
    const base = { workspaceId: user.workspaceId, envelopeId: envelope.id, colorTag: "blue" };
    await db.esigningEnvelopeRecipient.create({ data: { ...base, type: "SIGNER", name: "Siti Binte Ahmad", signedAt: new Date() } });
    await db.esigningEnvelopeRecipient.create({ data: { ...base, type: "SIGNER", name: "Removed Person", removedAt: new Date() } });
    await db.esigningEnvelopeRecipient.create({ data: { ...base, type: "CC", name: "Copied Person" } });
    await db.esigningEnvelopeRecipient.create({ data: { ...base, type: "SIGNER", name: "Ravi Menon" } });
    expect(await loadClientLinkGreeting(user.ctx, item("envelope-" + envelope.id, "sign"))).toBe("Ravi");
  });

  it("greets the lowest signing step first, and never the person looking at the preview", async () => {
    const user = await makeVaultUser("greeting-order", [["esigning", "READ"]]);
    made.push(user.workspaceId);
    const envelope = await db.esigningEnvelope.create({ data: { workspaceId: user.workspaceId, createdById: user.userId, title: "Ordered", certificateId: "cert-" + randomBytes(5).toString("hex") } });
    const base = { workspaceId: user.workspaceId, envelopeId: envelope.id, colorTag: "blue", type: "SIGNER" as const };
    await db.esigningEnvelopeRecipient.create({ data: { ...base, name: "Second Signer", signingOrder: 2 } });
    await db.esigningEnvelopeRecipient.create({ data: { ...base, name: "Unordered Signer" } });
    await db.esigningEnvelopeRecipient.create({ data: { ...base, name: "Mei Ling Tan", signingOrder: 1 } });
    // Mei Ling Tan is the staff member looking: skipped, so the next step is greeted.
    expect(await loadClientLinkGreeting({ ...user.ctx, actorName: "Mei Ling Tan" }, item("envelope-" + envelope.id, "sign"))).toBe("Second");
    expect(await loadClientLinkGreeting({ ...user.ctx, actorName: "Someone Else" }, item("envelope-" + envelope.id, "sign"))).toBe("Mei Ling");
    await db.esigningEnvelopeRecipient.deleteMany({ where: { envelopeId: envelope.id, name: { not: "Mei Ling Tan" } } });
    expect(await loadClientLinkGreeting({ ...user.ctx, actorName: "mei ling tan" }, item("envelope-" + envelope.id, "sign"))).toBe("");
  });

  it("greets the first person a document request went to", async () => {
    const user = await makeVaultUser("greeting-request", [["intake", "READ"]]);
    made.push(user.workspaceId);
    const request = await db.clientRequest.create({
      data: { workspaceId: user.workspaceId, companyId: user.company.id, title: "Year-end documents", publicTokenHash: "hash-greeting", createdById: user.userId },
    });
    await db.documentRequestRecipient.create({ data: { workspaceId: user.workspaceId, requestId: request.id, name: "Mei Ling Tan", email: "mei@example.test" } });
    expect(await loadClientLinkGreeting(user.ctx, item("request-" + request.id, "upload"))).toBe("Mei Ling");
  });

  it("gives nothing when there is no item, no recipient, or the record is in another workspace", async () => {
    const mine = await makeVaultUser("greeting-none", [["esigning", "READ"]]);
    const theirs = await makeVaultUser("greeting-other", [["esigning", "READ"]]);
    made.push(mine.workspaceId, theirs.workspaceId);
    const envelope = await db.esigningEnvelope.create({ data: { workspaceId: theirs.workspaceId, createdById: theirs.userId, title: "Theirs", certificateId: "cert-" + randomBytes(5).toString("hex") } });
    await db.esigningEnvelopeRecipient.create({ data: { workspaceId: theirs.workspaceId, envelopeId: envelope.id, colorTag: "blue", type: "SIGNER", name: "Other Person" } });
    expect(await loadClientLinkGreeting(mine.ctx, undefined)).toBe("");
    expect(await loadClientLinkGreeting(mine.ctx, item("envelope-" + envelope.id, "sign"))).toBe("");
    expect(await loadClientLinkGreeting(mine.ctx, item("request-nothing", "upload"))).toBe("");
  });
});
