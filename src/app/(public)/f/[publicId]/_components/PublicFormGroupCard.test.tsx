import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormGroupCard } from "./PublicFormGroupCard";

describe("PublicFormGroupCard", () => {
  it("renders its children inside the pub-card class", () => {
    const html = renderToStaticMarkup(
      <PublicFormGroupCard>
        <span>Question one</span>
      </PublicFormGroupCard>,
    );
    expect(html).toBe('<div class="pub-card"><span>Question one</span></div>');
  });
});
