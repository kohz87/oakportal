import { describe, expect, it } from "vitest";
import { setupOutcomeText } from "./setup-outcome-text";

const none = { created: 0, linked: 0, rulesAttached: 0, redated: 0, cancelled: 0 };

describe("setup outcome text", () => {
  it("says what was added and linked", () => {
    expect(setupOutcomeText({ ...none, created: 5, linked: 2 })).toBe("Deadlines set up: 5 deadlines added, 2 existing deadlines linked");
    expect(setupOutcomeText({ ...none, created: 1 })).toBe("Deadlines set up: 1 deadline added");
  });

  it("says when nothing was needed", () => {
    expect(setupOutcomeText(none)).toBe("Nothing to set up: the deadlines were already in place");
  });

  it("says when only rules were added", () => {
    expect(setupOutcomeText({ ...none, rulesAttached: 1 })).toBe("Deadline rules added; no deadlines are due yet");
  });
});
