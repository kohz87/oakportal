import { describe, expect, it } from "vitest";
import { matchedCompanyIds } from "./matched-company-ids";
import type { MailMessage } from "./mail-message";

const book = new Map<string, string[]>([
  ["client@zz-test.example", ["co-a"]],
  ["shared@zz-test.example", ["co-a", "co-b"]],
  ["other@zz-two.example", ["co-b"]],
]);
const mail = (from: string | null, recipients: string[]): MailMessage => ({
  internetMessageId: "<m@mail.example>",
  subject: null,
  from,
  recipients,
  sentAt: null,
  webLink: null,
  conversationId: null,
});

describe("matchedCompanyIds", () => {
  it("matches the company of a known From address", () => {
    expect(matchedCompanyIds(mail("client@zz-test.example", ["office@firm.example"]), book)).toEqual(["co-a"]);
  });

  it("matches a known To or Cc address, and lists every company that holds it", () => {
    expect(matchedCompanyIds(mail("office@firm.example", ["shared@zz-test.example"]), book).sort()).toEqual(["co-a", "co-b"]);
  });

  it("lists a company once even when several of its addresses are in the mail", () => {
    expect(matchedCompanyIds(mail("client@zz-test.example", ["shared@zz-test.example", "other@zz-two.example"]), book).sort()).toEqual(["co-a", "co-b"]);
  });

  it("matches nothing for unknown addresses or the shared mailbox (it is not in the book)", () => {
    expect(matchedCompanyIds(mail("office@firm.example", ["stranger@elsewhere.example"]), book)).toEqual([]);
    expect(matchedCompanyIds(mail(null, []), book)).toEqual([]);
  });

  it("matches the exact address only", () => {
    expect(matchedCompanyIds(mail("client@zz-test.example.evil.example", ["xclient@zz-test.example"]), book)).toEqual([]);
  });
});
