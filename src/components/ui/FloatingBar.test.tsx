import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FloatingBar } from "./FloatingBar";

describe("FloatingBar", () => {
  it("puts Back and the hint in one group, then the note, then the buttons", () => {
    const html = renderToStaticMarkup(
      <FloatingBar
        label="Wizard steps"
        start={<button>Back</button>}
        hint="Add at least one signer."
        hintId="hint-1"
        status="Draft saved 14:05"
        end={<button>Save</button>}
      />,
    );
    expect(html).toContain('aria-label="Wizard steps"');
    const back = html.indexOf(">Back<");
    const hint = html.indexOf("Add at least one signer.");
    const note = html.indexOf("Draft saved 14:05");
    const save = html.indexOf(">Save<");
    expect(back).toBeGreaterThan(-1);
    expect(back < hint && hint < note && note < save).toBe(true);
    expect(html.indexOf("floatbar-start")).toBeLessThan(hint);
    expect(html).toContain('<span id="hint-1" class="floatbar-hint" title="Add at least one signer.">Add at least one signer.</span>');
  });

  it("leaves out the hint and the note when there are none, and keeps the buttons on the right", () => {
    const html = renderToStaticMarkup(<FloatingBar label="Wizard steps" start={<button>Back</button>} end={<button>Next</button>} />);
    expect(html).not.toContain("floatbar-hint");
    expect(html).not.toContain("floatbar-status");
    expect(html).toContain("floatbar-start");
    expect(html).toContain('<div class="floatbar-end"><button');
  });
});
