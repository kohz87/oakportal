import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

describe("the signed-on date of generated documents", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("shows the signed date only to a person who can read e-signing", async () => {
    const ws = await makeWorkspace("generated-signed-on");
    const reader = await makeRole(ws.id, [["generation", "READ"], ["esigning", "READ"]]);
    const plain = await makeRole(ws.id, [["generation", "READ"]]);
    const userA = await makeUser({ name: "Mei Ling Tan" });
    const userB = await makeUser({ name: "Tan Wei Ming" });
    await makeMembership(userA.id, ws.id, reader.id);
    await makeMembership(userB.id, ws.id, plain.id);
    const finalizedAt = new Date("2026-03-01T00:00:00Z");
    await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Unsigned letter", content: "Dear client", createdById: userA.id, status: "FINALIZED", finalizedAt },
    });
    await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Signed letter", content: "Dear client", createdById: userA.id, status: "FINALIZED", finalizedAt, signedAt: new Date("2026-03-05T00:00:00Z") },
    });

    const sent = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Letter signed by envelope", content: "Dear client", createdById: userA.id, status: "FINALIZED", finalizedAt },
    });
    const completedAt = new Date("2026-03-09T00:00:00Z");
    const envelope = await db.esigningEnvelope.create({
      data: { workspaceId: ws.id, createdById: userA.id, title: "Letter", status: "COMPLETED", completedAt, certificateId: "CERT-SIGNED-ON-" + ws.id },
    });
    await db.esigningEnvelopeDocument.create({
      data: { workspaceId: ws.id, envelopeId: envelope.id, generatedDocumentId: sent.id, sourceKind: "GENERATED", fileName: "letter.pdf", originalHash: "ab".repeat(32), pageCount: 1, sortOrder: 0, fileSize: 100 },
    });

    const asReader = await listGeneratedDocuments(personCtx(userA.id, ws.id, reader.id), {});
    expect(asReader.find((row) => row.title === "Unsigned letter")?.signedAt).toBeNull();
    expect(asReader.find((row) => row.title === "Signed letter")?.signedAt).toEqual(new Date("2026-03-05T00:00:00Z"));

    expect(asReader.find((row) => row.title === "Letter signed by envelope")?.signedAt).toEqual(completedAt);

    const asPlain = await listGeneratedDocuments(personCtx(userB.id, ws.id, plain.id), {});
    expect(asPlain).toHaveLength(3);
    expect(asPlain.every((row) => row.signedAt === null)).toBe(true);
  });
});
