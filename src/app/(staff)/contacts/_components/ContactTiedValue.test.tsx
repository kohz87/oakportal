import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactTiedValue } from "./ContactTiedValue";

describe("ContactTiedValue", () => {
  it("names the company only for a value kept for one, and shows a dash for none", () => {
    expect(renderToStaticMarkup(<ContactTiedValue value="wei@example.com" />)).toBe("wei@example.com");
    expect(renderToStaticMarkup(<ContactTiedValue value="wei@example.com" company="ZZ UX TEST Harbour" />)).toBe('wei@example.com<span class="mut"> · ZZ UX TEST Harbour</span>');
    expect(renderToStaticMarkup(<ContactTiedValue value={null} />)).toBe("—");
  });
});
