import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { handToScore } from "@/server/score/hand-to-score";
import { listScoreTriggers } from "@/server/score/list-score-triggers";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const fetchMock = vi.hoisted(() => vi.fn<typeof fetch>());
vi.mock("@/lib/score/create-pinned-fetch", () => ({
  createPinnedFetch: () => fetchMock,
  PINNED_RESPONSE_LIMIT_BYTES: 64 * 1024,
}));

let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("score-vault-doc", [
    ["mcp", "READ"], ["mcp", "UPDATE"], ["vault", "CREATE"], ["vault", "READ"],
  ]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

describe("Hand to Score on a vault document", () => {
  it("lists the vault document trigger in Setup", async () => {
    const listed = await listScoreTriggers(staff.ctx);
    expect(listed.find((row) => row.kind === "VAULT_DOCUMENT")).toMatchObject({ label: "Vault document", configured: false });
  });

  it("sends the category, company, company and record id, and nothing else", async () => {
    await saveScoreTrigger(staff.ctx, { kind: "VAULT_DOCUMENT", triggerUrl: "http://127.0.0.1:8740/hooks/vault", secret: SECRET, enabled: true });
    const upload = await uploadVaultDocument(staff.ctx, {
      file: { name: "HL-0100.pdf", type: "application/pdf", bytes: await makePdfBytes(["Invoice text from Harbourline Logistics, NRIC S1234567D"]) },
      companyId: staff.company.id,
      category: "ACCOUNTS_PAYABLE",
      source: "STAFF",
    });
    fetchMock.mockResolvedValueOnce(new Response('{"ok":true,"jobId":"job_v1"}', { status: 200 }));
    const result = await handToScore(staff.ctx, { kind: "VAULT_DOCUMENT", resource: "vault", resourceId: upload.documentId });
    expect(result.jobId).toBe("job_v1");
    const body = String(fetchMock.mock.calls[0]![1]?.body);
    const sent = JSON.parse(body) as { ref: string; recordId: string; details: string[] };
    expect(sent.ref).toBe("Accounts payable - Kopi Lane Holdings Pte. Ltd.");
    expect(body).not.toContain("HL-0100");
    expect(sent.recordId).toBe(upload.documentId);
    expect(sent.details.join(" ")).toContain("Kopi Lane Holdings Pte. Ltd.");
    expect(sent.details.join(" ")).toContain("Accounts payable");
    expect(body).not.toContain("S1234567D");
    expect(body).not.toContain("Harbourline Logistics, NRIC");
  });
});
