import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SigningList } from "./SigningList";

describe("SigningList", () => {
  it("shows the heading, the steps in order with the current one first, and the names", () => {
    const html = renderToStaticMarkup(
      <SigningList
        signing={{
          total: 3,
          signed: 1,
          heading: "Still to sign",
          groups: [
            { label: "Step 2 (now)", names: ["Mei Ling (opened)"] },
            { label: "Step 3", names: ["Ken Lim"] },
          ],
        }}
      />,
    );
    expect(html).toContain("Still to sign");
    expect(html.indexOf("Step 2 (now)")).toBeLessThan(html.indexOf("Step 3"));
    expect(html).toContain("Mei Ling (opened)");
    expect(html).toContain("Ken Lim");
  });

  it("lists no names when everyone has signed", () => {
    const html = renderToStaticMarkup(
      <SigningList
        signing={{
          total: 2,
          signed: 2,
          heading: "Everyone has signed",
          groups: [],
        }}
      />,
    );
    expect(html).toContain("Everyone has signed");
    expect(html).not.toContain("<ul");
  });
});
