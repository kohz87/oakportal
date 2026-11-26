import { describe, expect, it } from "vitest";
import { buildRequestMail } from "./build-request-mail";

const base = {
  companyName: "Kopi Lane Holdings",
  recipientName: "Mei Ling Tan",
  message: null,
  items: ["Bank statements, last 2 months", "Fixed asset list"],
  link: "https://portal.example.test/r/abc",
  dueDate: new Date("2026-12-04T00:00:00Z"),
  reminder: false,
};

describe("buildRequestMail", () => {
  it("names the company, greets the recipient and lists the items with the link", () => {
    const mail = buildRequestMail(base);
    expect(mail.subject).toBe("Documents needed for Kopi Lane Holdings");
    expect(mail.text).toContain("Hello Mei Ling Tan,");
    expect(mail.text).toContain("- Fixed asset list");
    expect(mail.text).toContain("Upload them here: https://portal.example.test/r/abc");
  });

  it("gives the due date when there is one and leaves it out when not", () => {
    expect(buildRequestMail(base).text).toContain("Please send them by 4 Dec 2026.");
    expect(buildRequestMail({ ...base, dueDate: null }).text).not.toContain("Please send them by");
  });

  it("uses the staff message when given and marks reminders in the subject", () => {
    const mail = buildRequestMail({ ...base, message: "Thank you for your help." });
    expect(mail.text).toContain("Thank you for your help.");
    const reminder = buildRequestMail({ ...base, reminder: true });
    expect(reminder.subject.startsWith("Reminder: ")).toBe(true);
    expect(reminder.text).toContain("This is a reminder.");
  });
});
