import { describe, expect, it } from "vitest";
import { ANSWER_STYLE, buildAskPayload } from "./build-ask-payload";

describe("buildAskPayload", () => {
  it("asks Score to answer with the app's date, time and money formats", () => {
    const body = JSON.parse(buildAskPayload({ questionId: "q1", question: "What is due?", path: "/deadlines", title: "Deadlines", companyName: null })) as { details: string[] };
    expect(body.details).toContain(ANSWER_STYLE);
    expect(ANSWER_STYLE).toMatch(/1 Dec 2026/);
    expect(ANSWER_STYLE).toMatch(/S\$1,234\.00/);
    expect(ANSWER_STYLE).toMatch(/Singapore time/);
  });
});
