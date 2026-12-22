import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FORM_NOTICE_CODES } from "@/server/forms/public/form-notice-code";
import { PublicFormNotice } from "./PublicFormNotice";

describe("PublicFormNotice", () => {
  it("shows the good notices as a status and every other notice as an alert", () => {
    const good = ["saved", "uploaded", "resumed", "removed", "entries", "copy-sent", "name-checked"];
    for (const code of FORM_NOTICE_CODES) {
      const html = renderToStaticMarkup(<PublicFormNotice code={code} />);
      expect(html, code).toContain(good.includes(code) ? 'role="status"' : 'role="alert"');
      expect(/auth-ok[^"]*\bbad\b/.test(html), code).toBe(!good.includes(code));
    }
  });
});
