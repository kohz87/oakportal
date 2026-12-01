import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PasswordRules } from "./PasswordRules";

describe("PasswordRules", () => {
  it("leaves every rule plain before anything is typed, and says when the history rule is checked", () => {
    const html = renderToStaticMarkup(<PasswordRules password="" />);
    expect(html).not.toContain('class="ok"');
    expect(html).not.toContain('class="bad"');
    expect(html).toContain("Not one of your last 5 passwords (checked when you save)");
  });
  it("marks a broken rule red and a met rule green once something is typed", () => {
    const html = renderToStaticMarkup(<PasswordRules password="short1" />);
    expect(html).toMatch(/<li class="ok">A number<\/li>/);
    expect(html).toMatch(/<li class="bad">At least 12 characters<\/li>/);
    expect(html).toMatch(/<li class="bad">An upper and a lower case letter<\/li>/);
  });
});
