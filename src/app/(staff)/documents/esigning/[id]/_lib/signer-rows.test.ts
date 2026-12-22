import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "./envelope-types";
import { signerRows } from "./signer-rows";

const signer = { id: "r1", name: "ZZ Signer One", type: "SIGNER", status: "NOTIFIED", email: "zz.signer@example.test", linkAvailable: true };
const cc = { id: "c1", name: "ZZ Copy Person", type: "CC", status: "QUEUED", email: "zz.copy@example.test" };
const envelopeWith = (recipients: object[]) => ({ id: "e1", status: "SENT", signingOrder: "PARALLEL", recipients, events: [] }) as unknown as EnvelopeView;

describe("signerRows", () => {
  it("returns the signers only, never the CC people", () => {
    expect(signerRows(envelopeWith([cc, signer]), "EMAIL").map((row) => row.id)).toEqual(["r1"]);
    expect(signerRows(envelopeWith([cc]), "EMAIL")).toEqual([]);
  });
});
