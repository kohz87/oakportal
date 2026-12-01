import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ActionState } from "./action-result";
import { useKeptForm } from "./use-kept-form";

function Probe() {
  const { blocked, formProps } = useKeptForm<ActionState>(async () => ({ ok: true }), null);
  return (
    <form {...formProps}>
      <input name="idNumber" />
      <button type="submit" disabled={blocked}>
        Save
      </button>
    </form>
  );
}

// A server render is what the browser holds before the page has loaded: no effect has run yet.
describe("useKeptForm before the page is ready", () => {
  const html = renderToStaticMarkup(<Probe />);
  it("posts, never gets, so typed text cannot reach the address bar", () => {
    expect(html).toContain('method="post"');
  });
  it("turns the browser's own checks off", () => {
    expect(html).toContain("noValidate");
  });
  it("starts with the submit button disabled", () => {
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });
});
