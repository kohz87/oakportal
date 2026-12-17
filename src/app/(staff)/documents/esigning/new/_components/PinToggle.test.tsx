import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PinToggle } from "./PinToggle";

describe("PinToggle", () => {
  it("says Pin for a person who is not pinned, and Unpin for one who is, with no pressed state to contradict the words", () => {
    const off = renderToStaticMarkup(<PinToggle name="ZZ UX TEST Ann" pinned={false} disabledReason={null} busy={false} onToggle={() => undefined} />);
    expect(off).toContain(">Pin</button>");
    expect(off).toContain('aria-label="Pin ZZ UX TEST Ann"');
    const on = renderToStaticMarkup(<PinToggle name="ZZ UX TEST Ann" pinned disabledReason={null} busy={false} onToggle={() => undefined} />);
    expect(on).toContain(">Unpin</button>");
    expect(on).toContain('aria-label="Unpin ZZ UX TEST Ann"');
    expect(off + on).not.toContain("aria-pressed");
  });

  it("shows the reason and cannot be used when the person cannot be pinned", () => {
    const html = renderToStaticMarkup(
      <PinToggle name="ZZ UX TEST Ann" pinned={false} disabledReason="Add an email to pin" busy={false} onToggle={() => undefined} />,
    );
    expect(html).toContain("Add an email to pin");
    expect(html).toContain('aria-disabled="true"');
  });

  it("says why a pin was refused, beside the button", () => {
    const html = renderToStaticMarkup(
      <PinToggle name="ZZ UX TEST Ann" pinned={false} disabledReason={null} busy={false} error="Save an email to Contacts first." onToggle={() => undefined} />,
    );
    expect(html).toMatch(/<\/button><span class="form-error esg-pin-error" role="alert">Save an email to Contacts first\.<\/span>/);
  });
});
