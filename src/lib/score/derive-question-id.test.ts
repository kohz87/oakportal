import { describe, expect, it } from "vitest";
import { deriveQuestionId } from "./derive-question-id";

describe("deriveQuestionId", () => {
  it("gives the same id for the same webhook-id and a different one for another webhook-id or workspace", () => {
    expect(deriveQuestionId("ws_kopi", "msg_abc")).toBe(deriveQuestionId("ws_kopi", "msg_abc"));
    expect(deriveQuestionId("ws_kopi", "msg_abc")).not.toBe(deriveQuestionId("ws_kopi", "msg_abd"));
    expect(deriveQuestionId("ws_kopi", "msg_abc")).not.toBe(deriveQuestionId("ws_harbour", "msg_abc"));
  });

  it("is a fixed prefix and lowercase hex, within the 64 characters Score hands back", () => {
    expect(deriveQuestionId("ws_kopi", "msg_abc")).toMatch(/^ask_[0-9a-f]{24}$/);
  });
});
