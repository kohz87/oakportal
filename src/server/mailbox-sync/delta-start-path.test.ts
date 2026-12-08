import { describe, expect, it } from "vitest";
import { deltaStartPath } from "./delta-start-path";

describe("deltaStartPath", () => {
  it("selects only the kept fields and filters by received time over the look-back", () => {
    const path = deltaStartPath("office@firm.example", "inbox", 30, new Date("2026-12-08T00:00:00Z"));
    expect(path).toBe(
      "/users/office%40firm.example/mailFolders/inbox/messages/delta?$select=internetMessageId,subject,from,toRecipients,ccRecipients,receivedDateTime,sentDateTime,webLink,conversationId&$filter=receivedDateTime ge 2026-11-08T00:00:00.000Z",
    );
    expect(path).not.toMatch(/body|preview|attachments/i);
  });
});
