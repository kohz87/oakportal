import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { encodeAnswers } from "./encode-answers";

const slot: AnswerField = { key: "slot", type: "SHORT_TEXT", label: "Slot", isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, inputType: "time_timezone" };

describe("encodeAnswers", () => {
  it("stores a time with its zone as { time, timezone }, as the old product did", () => {
    expect(encodeAnswers([slot], { slot: "14:30 Asia/Tokyo" })).toEqual({ slot: { time: "14:30", timezone: "Asia/Tokyo" } });
  });
  it("leaves other text answers as they are", () => {
    const plain: AnswerField = { ...slot, key: "name", inputType: null };
    expect(encodeAnswers([plain], { name: "Ana" })).toEqual({ name: "Ana" });
  });
});
