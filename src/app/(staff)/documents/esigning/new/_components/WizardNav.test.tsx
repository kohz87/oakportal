import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WizardNav } from "./WizardNav";

const handlers = { onBack: vi.fn(), onSaveExit: vi.fn(), onPrimary: vi.fn() };

describe("WizardNav", () => {
  it("puts Back on the left, then Save & Exit, then the primary button", () => {
    const html = renderToStaticMarkup(<WizardNav back={2} shortLabel="Next" primaryLabel="Next: place fields" reason={null} busy={false} {...handlers} />);
    const back = html.indexOf(">Back<");
    const saveExit = html.indexOf("Save &amp; Exit");
    const primary = html.indexOf("Next: place fields");
    // The phone label rides along; the button is still named in full.
    expect(html).toContain('aria-label="Next: place fields"');
    expect(html).toContain('<span class="floatbar-short">Next</span>');
    expect(back).toBeGreaterThan(-1);
    expect(back).toBeLessThan(saveExit);
    expect(saveExit).toBeLessThan(primary);
  });

  it("shows no Back button on step 1", () => {
    const html = renderToStaticMarkup(<WizardNav back={null} shortLabel="Next" primaryLabel="Next: signers" reason="Add at least one document." busy={false} {...handlers} />);
    expect(html).not.toContain(">Back<");
    expect(html).toContain("Save &amp; Exit");
  });

  it("shows the reason beside Back on the same row, and disables the primary button", () => {
    const html = renderToStaticMarkup(
      <WizardNav back={1} shortLabel="Next" primaryLabel="Next: place fields" reason="Add at least one signer." busy={false} {...handlers} />,
    );
    expect(html).toContain("Add at least one signer.");
    const primaryTag = html.match(/<button[^>]*aria-label="Next: place fields"[^>]*>/)?.[0] ?? "";
    expect(primaryTag).toContain("disabled");
    const describedBy = primaryTag.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain('id="' + describedBy + '"');
    expect(html).toMatch(/<div class="floatbar-start"><button[^>]*>.*?Back<\/button><span id="[^"]+" class="floatbar-hint"[^>]*>Add at least one signer\.<\/span><\/div>/);
  });

  it("puts the saved note, then Discard draft beside Save & Exit", () => {
    const html = renderToStaticMarkup(
      <WizardNav back={1} shortLabel="Next" primaryLabel="Next: place fields" reason={null} busy={false} status="Draft saved" discard={<button>Discard draft</button>} {...handlers} />,
    );
    expect(html.indexOf("Draft saved")).toBeLessThan(html.indexOf("floatbar-end"));
    expect(html).toMatch(/<div class="floatbar-end"><button>Discard draft<\/button><button[^>]*>.*?Save &amp; Exit/);
  });

  it("shows progress on the primary button and keeps it off while sending", () => {
    const html = renderToStaticMarkup(<WizardNav back={4} shortLabel="Send" primaryLabel="Send envelope" working="Sending…" reason={null} busy {...handlers} />);
    const primaryTag = html.match(/<button[^>]*aria-label="Sending…"[^>]*>/)?.[0] ?? "";
    expect(primaryTag).toContain("disabled");
    expect(primaryTag).toContain('aria-busy="true"');
    expect(html).not.toContain("Send envelope");
  });
});
