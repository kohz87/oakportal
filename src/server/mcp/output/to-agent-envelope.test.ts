import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "@/server/esigning/get-envelope";
import { toAgentEnvelope } from "./to-agent-envelope";

describe("toAgentEnvelope", () => {
  it("says a completion email stayed in the outbox, and gives no address or stored error", () => {
    const view = {
      documents: [],
      recipients: [],
      pdfGenerationError: "ENOENT /srv/private",
      events: [{ action: "EMAIL_SENT", createdAt: new Date(), recipientId: null, mail: "completion", maybeSent: false, outbox: true, to: "copy@kopi.example" }],
    } as unknown as EnvelopeView;
    const out = toAgentEnvelope(view);
    expect(out.events[0]).toMatchObject({ mail: "completion", outbox: true });
    expect(JSON.stringify(out)).not.toContain("copy@kopi.example");
    expect(JSON.stringify(out)).not.toContain("/srv/private");
  });
});
