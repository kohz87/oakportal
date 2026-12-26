import { describe, expect, it } from "vitest";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { holdsOpenSignLine } from "./holds-open-sign-line";

describe("holdsOpenSignLine", () => {
  const print = (...content: object[]) => renderTemplateHtml({ contentJson: { type: "doc", content }, data: {}, partials: [] });
  const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

  it("finds a typed line and a signature block kept as plain text", () => {
    expect(holdsOpenSignLine("<p>Signed: ______________</p>")).toBe(true);
    expect(holdsOpenSignLine(sanitizeTemplateHtml(print({ type: "oakSignature", attrs: { role: "ZZ", fields: ["signature", "name"] } })))).toBe(true);
  });

  it("passes over ordinary wording", () => {
    expect(holdsOpenSignLine(print(para("ZZ work for the client, signed by both.")))).toBe(false);
    expect(holdsOpenSignLine('<p style="break-inside:avoid">ZZ kept on one page</p>')).toBe(false);
    expect(holdsOpenSignLine("")).toBe(false);
  });
});
