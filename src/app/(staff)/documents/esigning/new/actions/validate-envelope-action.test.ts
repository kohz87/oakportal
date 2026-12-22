import { describe, expect, it, vi } from "vitest";
import { saveFieldsAction } from "./save-fields-action";
import { validateEnvelopeAction } from "./validate-envelope-action";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/server/esigning/set-envelope-fields", () => ({ setEnvelopeFields: vi.fn() }));
vi.mock("@/server/esigning/validate-envelope-for-send", () => ({
  validateEnvelopeForSend: async () => ({ ok: true, problems: [], warnings: ["Check this"] }),
}));
vi.mock("../_data/load-signature-blocks", () => ({ loadSignatureBlocks: async () => [] }));

const envelopeId = "11111111-1111-4111-8111-111111111111";

describe("the send check actions", () => {
  it("pass the warnings to the wizard", async () => {
    expect(await validateEnvelopeAction({ envelopeId })).toEqual({ ok: true, sendable: true, problems: [], warnings: ["Check this"], blocks: [] });
    expect(await saveFieldsAction({ envelopeId, fields: [], seen: {} })).toEqual({ ok: true, problems: [], warnings: ["Check this"], blocks: [] });
  });
});
