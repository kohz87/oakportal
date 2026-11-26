import { describe, expect, it } from "vitest";
import { chooseStartHereState, type StartHereFacts } from "./start-here-state";

const BASE: StartHereFacts = {
  connected: true,
  isPerson: true,
  chosenManual: false,
  canOffer: true,
  hasDraft: false,
  hasOpenJob: false,
};

describe("chooseStartHereState", () => {
  it("offers when Score is connected, the trigger is on and nothing is open", () => {
    expect(chooseStartHereState(BASE)).toBe("offer");
  });
  it("shows working while a job is open", () => {
    expect(chooseStartHereState({ ...BASE, hasOpenJob: true })).toBe("working");
  });
  it("shows the draft ahead of a job that is still marked open", () => {
    expect(chooseStartHereState({ ...BASE, hasOpenJob: true, hasDraft: true })).toBe("draft");
  });
  it("shows the plain steps when the person chose Do it myself, even with a draft", () => {
    expect(chooseStartHereState({ ...BASE, chosenManual: true, hasDraft: true })).toBe("manual");
  });
  it("shows the plain steps when Score is not connected or the caller is an agent", () => {
    expect(chooseStartHereState({ ...BASE, connected: false })).toBe("manual");
    expect(chooseStartHereState({ ...BASE, isPerson: false, hasDraft: true })).toBe("manual");
  });
  it("shows the plain steps when there is nothing to offer", () => {
    expect(chooseStartHereState({ ...BASE, canOffer: false })).toBe("manual");
  });
});
