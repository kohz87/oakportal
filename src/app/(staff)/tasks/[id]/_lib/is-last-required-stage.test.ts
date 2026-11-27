import { describe, expect, it } from "vitest";
import { isLastRequiredStage } from "./is-last-required-stage";

const stage = (id: string, status: string, isRequired = true) => ({ id, status, isRequired });

describe("isLastRequiredStage", () => {
  it("is true for the final stage", () => {
    expect(isLastRequiredStage([stage("a", "COMPLETED"), stage("b", "IN_PROGRESS")], { id: "b" })).toBe(true);
  });

  it("is false while a required stage is still to do", () => {
    expect(isLastRequiredStage([stage("a", "IN_PROGRESS"), stage("b", "NOT_STARTED")], { id: "a" })).toBe(false);
  });

  it("ignores optional and skipped stages that remain", () => {
    expect(isLastRequiredStage([stage("a", "IN_PROGRESS"), stage("b", "NOT_STARTED", false), stage("c", "SKIPPED")], { id: "a" })).toBe(true);
  });
});
