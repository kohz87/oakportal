import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { restoreNameCheck } from "./restore-name-check";

const result = { name: "ZZ UX TEST", available: true, assessment: "AVAILABLE", checkedAt: "2026-12-22T00:00:00.000Z", dataAsOf: null, records: [], reasonCodes: [] };
const stored = JSON.stringify({ name: "ZZ UX TEST", proof: "123.abc", result });

describe("restoreNameCheck", () => {
  it("brings back the check of the name in the box", () => {
    expect(restoreNameCheck(stored, "  ZZ  UX TEST")).toMatchObject({ name: "ZZ UX TEST", proof: "123.abc", result: { assessment: "AVAILABLE" } });
  });

  it("never covers the result the server drew for the same name", () => {
    const server = { ...result, assessment: "IDENTICAL" as const, available: false };
    expect(restoreNameCheck(stored, "ZZ UX TEST", server)).toBeNull();
    expect(restoreNameCheck(stored, "ZZ UX TEST", { ...server, name: "ZZ UX TEST OLD" })).not.toBeNull();
  });

  it("brings back nothing for another name, nothing stored, or a damaged value", () => {
    expect(restoreNameCheck(stored, "ZZ UX TEST TWO")).toBeNull();
    for (const value of [null, "", "{", "null", "7", JSON.stringify({ name: "ZZ UX TEST", result: "no" })]) expect(restoreNameCheck(value, "ZZ UX TEST")).toBeNull();
  });
});

describe("the company name question as the server draws it", () => {
  it("shows the result kept on the draft, with no script", async () => {
    const { createElement } = await import("react");
    const { PublicFormNameCheckControl } = await import("./PublicFormNameCheckControl");
    const field = { id: "f", key: "company", type: "COMPANY_NAME_CHECK", label: "Name", isRequired: true, isReadOnly: false, nameCheck: { seen: "ZZ UX TEST", result } } as unknown as PublicFormField;
    const html = renderToStaticMarkup(createElement(PublicFormNameCheckControl, { field, value: "ZZ UX TEST", id: "f-company", aria: {}, checkUrl: "/f/x/name-check" }));
    expect(html).toContain("pub-name-check-title");
    // The hidden mark is added only once the page has loaded, so a page with no script is never held by the browser.
    expect(html).not.toContain("name-check-seen");
  });
});
