import { describe, expect, it, vi } from "vitest";
import { sendEnvelopeProposalTool } from "./send-envelope-proposal";

const h = vi.hoisted(() => ({ propose: vi.fn<(ctx: unknown, input: { fields: { incomingValue: string }[] }) => Promise<object>>(async () => ({})) }));

vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("../define-mcp-tool", () => ({ defineMcpTool: (tool: unknown) => tool }));
vi.mock("../propose", () => ({ createAgentProposal: h.propose }));
vi.mock("../find-pending-agent-proposal", () => ({ findPendingAgentProposal: async () => null }));
vi.mock("@/server/esigning/assert-draft-envelope", () => ({ assertDraftEnvelope: vi.fn() }));
vi.mock("@/server/esigning/envelope-draft-digest", () => ({ envelopeDraftDigest: async () => "digest" }));
vi.mock("@/server/esigning/load-envelope", () => ({ loadEnvelope: async () => ({ id: "e1", deliveryMethod: "EMAIL", title: "Sample", companyId: "c1" }) }));
vi.mock("@/server/esigning/load-send-snapshot", () => ({
  loadSendSnapshot: async () => ({
    status: "DRAFT",
    signingOrder: "PARALLEL",
    deliveryMethod: "EMAIL",
    documents: [{ id: "d1", fileName: "Agreement.pdf" }],
    recipients: [{ id: "r1", name: "김민준", type: "SIGNER", email: "민@example.test", signingOrder: null, signingGroup: null }],
    assignments: [{ recipientId: "r1", documentId: "d1" }],
    fields: [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }],
  }),
}));

describe("send_envelope_proposal", () => {
  it("tells the approver what cannot be printed, without any email address", async () => {
    const tool = sendEnvelopeProposalTool as unknown as { run: (ctx: unknown, args: { envelopeId: string }) => Promise<unknown> };
    await tool.run({ workspaceId: "w1" }, { envelopeId: "e1" });
    const who = h.propose.mock.calls[0][1].fields[0].incomingValue;
    expect(who).toContain('Check before sending: Name "김민준"');
    expect(who).not.toContain("@");
  });
});
