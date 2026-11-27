import { describe, expect, it } from "vitest";
import { summarizeChanges } from "./summarize-changes";

describe("summarizeChanges", () => {
  it("shows the agent-proposed sender address to the reviewer as a labelled line", () => {
    const lines = summarizeChanges({ companyId: "c1", channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "Please see attached.", fromEmail: "mei.ling@kopilane.example" });
    expect(lines).toContainEqual({ label: "From (sender address)", value: "mei.ling@kopilane.example" });
  });
});
