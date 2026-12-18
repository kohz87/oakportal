import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompanyEditAddressCard } from "./CompanyEditAddressCard";
import type { CompanyEditDefaults } from "../_lib/company-types";

const values = {
  addrBlock: "10",
  addrStreetName: "Kopi Lane",
  addrBuilding: "",
  addrLevel: "",
  addrUnit: "",
  addrCountry: "Singapore",
  addrPostalCode: "049712",
} as CompanyEditDefaults;

// The whole <input> tag that carries the given field name.
function inputTagIn(markup: string, name: string): string {
  return markup.match(new RegExp('<input[^>]*name="' + name + '"[^>]*>'))?.[0] ?? "";
}

describe("CompanyEditAddressCard", () => {
  const inputTag = (name: string) => inputTagIn(html, name);
  const html = renderToStaticMarkup(<CompanyEditAddressCard values={values} errors={undefined} />);

  it("lists the address fields in order", () => {
    const order = ["Block", "Street name", "Building name", "Level", "Unit", "Country", "Postal code"].map((label) => html.indexOf(label));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("does not post the country", () => {
    expect(html).not.toMatch(/name="addrCountry"/);
    expect(html).toContain('readOnly=""');
  });

  it("shows the stored country and asks for a street name and postal code once a box has text", () => {
    expect(html).toContain('value="Singapore"');
    expect(inputTag("addrStreetName")).toContain("required");
    expect(inputTag("addrPostalCode")).toContain("required");
  });
});
