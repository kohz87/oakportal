import { describe, expect, it } from "vitest";
import { buildAccessCodeMail } from "./build-access-code-mail";

describe("buildAccessCodeMail", () => {
  it("has the subject, and its first text block is the intro with the code", () => {
    const mail = buildAccessCodeMail({ code: "123456", firmName: "ZZ UX TEST Firm" });
    expect(mail.subject).toBe("Your signing code");
    expect(mail.text.split("\n\n")[0]).toBe(
      "Your one-time code is 123456. It expires in 10 minutes. If you did not ask for it, you can ignore this email.",
    );
  });
  it("prints the code once in the text and once in the HTML, and carries no link", () => {
    const mail = buildAccessCodeMail({ code: "123456", firmName: "ZZ UX TEST Firm" });
    expect(mail.text.split("123456").length - 1).toBe(1);
    expect(mail.html.split("123456").length - 1).toBe(1);
    expect(mail.html).not.toContain("<a ");
  });
  it("names the firm, and never prints null when there is no firm", () => {
    expect(buildAccessCodeMail({ code: "123456", firmName: "ZZ UX TEST Firm" }).html).toContain("ZZ UX TEST Firm");
    const bare = buildAccessCodeMail({ code: "123456", firmName: null });
    expect(bare.html).not.toContain("null");
    expect(bare.text).not.toContain("null");
  });
});
