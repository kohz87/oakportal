import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountPicker } from "./AccountPicker";

describe("AccountPicker", () => {
  it("is a combobox that posts the chosen account id under its name, empty until one is chosen", () => {
    const html = renderToStaticMarkup(<AccountPicker name="accountId" required options={[{ value: "a1", label: "1120 · Bank accounts · system account" }]} />);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('<input type="hidden" name="accountId" value=""');
    expect(html).not.toContain("1120 · Bank accounts");
  });
});
