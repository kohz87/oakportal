import { describe, expect, it } from "vitest";
import { MAX_EMAIL_LENGTH, MAX_MESSAGE_ID_LENGTH, MAX_WEB_URL_LENGTH } from "./mailbox-sync-constants";
import { normaliseMailMessage } from "./normalise-mail-message";

const who = (address: string) => ({ emailAddress: { address } });
const raw = {
  id: "g1",
  internetMessageId: "<a1@mail.example>",
  subject: "Quarterly figures",
  from: who("Alice@Firm.example"),
  toRecipients: [who("Client@ZZ-Test.example")],
  ccRecipients: [who("client@zz-test.example"), who("boss@zz-test.example")],
  receivedDateTime: "2026-12-01T01:00:00Z",
  sentDateTime: "2026-12-01T00:59:00Z",
  webLink: "https://outlook.office.com/mail/item/1",
  conversationId: "conv-1",
};

describe("normaliseMailMessage", () => {
  it("keeps only the fields it needs, in lower case, with To and Cc together once", () => {
    expect(normaliseMailMessage(raw)).toEqual({
      internetMessageId: "<a1@mail.example>",
      subject: "Quarterly figures",
      from: "alice@firm.example",
      recipients: ["client@zz-test.example", "boss@zz-test.example"],
      sentAt: new Date("2026-12-01T00:59:00Z"),
      webLink: "https://outlook.office.com/mail/item/1",
      conversationId: "conv-1",
    });
  });

  it("ignores a removed item", () => {
    expect(normaliseMailMessage({ id: "g1", "@removed": { reason: "deleted" } })).toBeNull();
  });

  it("skips an item with no internet message id or one too long for the column", () => {
    expect(normaliseMailMessage({ ...raw, internetMessageId: null })).toBeNull();
    expect(normaliseMailMessage({ ...raw, internetMessageId: "x".repeat(MAX_MESSAGE_ID_LENGTH + 1) })).toBeNull();
  });

  it("leaves out an address or link that does not fit its column, instead of failing", () => {
    const long = "a".repeat(MAX_EMAIL_LENGTH) + "@zz-test.example";
    const message = normaliseMailMessage({ ...raw, from: who(long), webLink: "https://outlook.office.com/" + "x".repeat(MAX_WEB_URL_LENGTH) });
    expect(message?.from).toBeNull();
    expect(message?.webLink).toBeNull();
  });

  it("links only https addresses, and takes the received time when there is no sent time", () => {
    const message = normaliseMailMessage({ ...raw, webLink: "javascript:alert(1)", sentDateTime: null });
    expect(message?.webLink).toBeNull();
    expect(message?.sentAt).toEqual(new Date("2026-12-01T01:00:00Z"));
  });
});
