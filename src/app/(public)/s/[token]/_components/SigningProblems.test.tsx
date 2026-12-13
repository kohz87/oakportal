import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningProblems } from "./SigningProblems";

describe("SigningProblems", () => {
  it("draws nothing when there are no problems", () => {
    expect(renderToStaticMarkup(<SigningProblems notes={[]} onShow={vi.fn()} />)).toBe("");
  });

  it("lists each refused answer with its message and a Show button", () => {
    const html = renderToStaticMarkup(
      <SigningProblems notes={[{ fieldId: "f-company", message: "Use up to 500 characters." }]} onShow={vi.fn()} />,
    );
    expect(html).toContain('id="error-f-company"');
    expect(html).toContain("Use up to 500 characters.");
    expect(html).toContain("Show");
    expect(html).toContain("form-error");
  });
});
