import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmDialog } from "./ConfirmDialog";

describe("ConfirmDialog", () => {
  const render = (props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) =>
    renderToStaticMarkup(
      <ConfirmDialog open title="Remove this detail?" confirmLabel="Remove detail" onConfirm={() => undefined} onCancel={() => undefined} {...props}>
        <p>It stays in the audit history.</p>
      </ConfirmDialog>,
    );

  it("shows nothing while closed", () => {
    expect(render({ open: false })).toBe("");
  });

  it("names the action, says what happens and offers Cancel next to the confirm button", () => {
    const html = render();
    expect(html).toContain("Remove this detail?");
    expect(html).toContain("It stays in the audit history.");
    expect(html).toContain(">Cancel<");
    expect(html).toContain("Remove detail");
    expect(html).toContain('role="dialog"');
  });

  it("makes the confirm button red for a dangerous action", () => {
    expect(render({ danger: true })).toContain('class="btn d"');
    expect(render({ danger: false })).toContain('class="btn p"');
  });

  it("turns the confirm button off until what is needed has been given", () => {
    const html = render({ confirmDisabled: true });
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Remove detail<\/button>/);
  });

  it("leaves the confirm button out when there is nothing to confirm", () => {
    const html = render({ confirmHidden: true, cancelLabel: "Close" });
    expect(html).not.toContain("Remove detail");
    expect(html).toContain(">Close<");
  });

  it("shows a failure under the text", () => {
    const html = render({ error: "Couldn't remove it." });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Couldn&#x27;t remove it.");
  });
});
