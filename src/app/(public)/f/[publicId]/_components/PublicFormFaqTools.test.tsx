import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormFaqTools } from "./PublicFormFaqTools";

describe("PublicFormFaqTools", () => {
  it("renders nothing on the server, so a page without script has no dead controls", () => {
    expect(renderToStaticMarkup(<PublicFormFaqTools search={true} targetId="faq-1" />)).toBe("");
  });

  it("renders nothing when search is off either", () => {
    expect(renderToStaticMarkup(<PublicFormFaqTools search={false} targetId="faq-1" />)).toBe("");
  });
});
