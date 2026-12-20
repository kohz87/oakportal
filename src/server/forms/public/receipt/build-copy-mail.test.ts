import { describe, expect, it } from "vitest";
import { buildCopyMail } from "./build-copy-mail";

describe("buildCopyMail", () => {
  it("names the form and says how long the link works", () => {
    const mail = buildCopyMail({
      formTitle: "Harbourline intake",
      reference: "A1B2C3D4",
      link: "https://portal.example.test/f/pub-1/answers?t=token",
    });
    expect(mail.subject).toBe("Your answers to Harbourline intake");
    expect(mail.text).toContain("This link works for 7 days.");
    expect(mail.text).toContain("https://portal.example.test/f/pub-1/answers?t=token");
  });

  it("escapes the form title in the html part", () => {
    const mail = buildCopyMail({ formTitle: "<b>Intake</b>", reference: "A1B2C3D4", link: "https://portal.example.test/x" });
    expect(mail.html).not.toContain("<b>Intake</b>");
    expect(mail.html).toContain("&lt;b&gt;Intake&lt;/b&gt;");
  });
});
