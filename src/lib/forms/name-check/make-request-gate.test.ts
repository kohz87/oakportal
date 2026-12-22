import { describe, expect, it } from "vitest";
import { makeRequestGate } from "./make-request-gate";

describe("makeRequestGate", () => {
  it("lets only the newest request answer; an older one that arrives late is dropped", () => {
    const gate = makeRequestGate();
    const first = gate.begin();
    const second = gate.begin();
    expect(gate.isLatest(first)).toBe(false);
    expect(gate.isLatest(second)).toBe(true);
  });

  it("a request started after an answer is still the latest", () => {
    const gate = makeRequestGate();
    const first = gate.begin();
    expect(gate.isLatest(first)).toBe(true);
    const third = gate.begin();
    expect(gate.isLatest(first)).toBe(false);
    expect(gate.isLatest(third)).toBe(true);
  });
});
