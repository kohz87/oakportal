import { describe, expect, it } from "vitest";
import type { ServiceDeadlineSetupPreview } from "@/server/client-services/preview-service-deadline-setup";
import { setupPreviewLines } from "./setup-preview-lines";

const base: ServiceDeadlineSetupPreview = { rulesToAttach: 0, toAdd: 0, toLink: 0, toRedate: 0, toCancel: 0, kept: 0, heldBack: 0, notes: [], canRun: true };

describe("setup preview lines", () => {
  it("names how many deadlines are added and linked, with the right plural", () => {
    expect(setupPreviewLines({ ...base, toAdd: 4, toLink: 1 })).toEqual(["Add 4 new deadlines.", "Link 1 existing deadline of this client to this service."]);
    expect(setupPreviewLines({ ...base, toAdd: 1 })).toEqual(["Add 1 new deadline."]);
  });

  it("lists rules, moves and cancellations only when there are some", () => {
    expect(setupPreviewLines({ ...base, rulesToAttach: 2, toRedate: 1, toCancel: 3, kept: 1 })).toEqual([
      "Add 2 deadline rules from this kind of service.",
      "Move 1 open deadline to a new date.",
      "Cancel 3 open deadlines that are no longer planned.",
      "1 open deadline no longer planned will stay open for you to review.",
    ]);
  });

  it("says so when there is nothing to do", () => {
    expect(setupPreviewLines({ ...base, canRun: false })).toEqual(["Nothing to set up right now.", "This service's deadlines are already in place."]);
    expect(setupPreviewLines({ ...base, canRun: false, notes: ["The client has no financial year end."] })).toEqual(["Nothing to set up right now."]);
  });
});
