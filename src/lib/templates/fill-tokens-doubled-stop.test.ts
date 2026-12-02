import { describe, expect, it } from "vitest";
import { fillTokens } from "./fill-tokens";

const scope = { data: { custom: { time: "2:30 pm", venue: "Acme Pte. Ltd." } }, aliases: {} } as unknown as Parameters<typeof fillTokens>[1];

describe("fillTokens and full stops", () => {
  it("prints one full stop when the value ends in one and the sentence stop follows", () => {
    expect(fillTokens("at {{custom.venue}}.", scope)).toBe("at Acme Pte. Ltd.");
    expect(fillTokens("at {{custom.time}}.", scope)).toBe("at 2:30 pm.");
  });
  it("leaves a value's full stop alone mid-sentence", () => {
    expect(fillTokens("at {{custom.venue}} today", scope)).toBe("at Acme Pte. Ltd. today");
  });
});
