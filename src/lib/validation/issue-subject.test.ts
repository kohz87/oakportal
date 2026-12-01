import { describe, expect, it } from "vitest";
import { issueSubject } from "./issue-subject";

describe("issueSubject", () => {
  it("turns a key into plain words", () => {
    expect(issueSubject(["companyId"])).toBe("company");
    expect(issueSubject(["dueDate"])).toBe("due date");
  });
  it("never says 'sent at', 'expires at' or 'closes at'", () => {
    expect(issueSubject(["sentAt"])).toBe("time");
    expect(issueSubject(["expiresAt"])).toBe("expiry time");
    expect(issueSubject(["expires"])).toBe("expiry");
    expect(issueSubject(["closesAt"])).toBe("closing time");
    expect(issueSubject(["closes"])).toBe("closing");
    expect(issueSubject(["createdAt"])).toBe("created time");
  });
  it("gives nothing for a key a person typed", () => {
    expect(issueSubject(["not a key!"])).toBe("");
  });
});
