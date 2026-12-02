import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SYNC_UNAVAILABLE_REASON, SyncButtons } from "./SyncButtons";

describe("SyncButtons", () => {
  it("shows both buttons as off (aria-disabled, never a submit), each described by the reason", () => {
    const html = renderToStaticMarkup(<SyncButtons />);
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const tag of buttons) {
      expect(tag).toContain('aria-disabled="true"');
      expect(tag).toContain('type="button"');
      expect(tag).toMatch(/aria-describedby="[^"]+"/);
    }
    expect(html).toContain("Sync MAS daily");
    expect(html).toContain("Sync MAS monthly");
    expect(SYNC_UNAVAILABLE_REASON).toBe("MAS rates can't be fetched automatically yet. Use Add manual rate to enter rates by hand.");
    expect(html).toContain(SYNC_UNAVAILABLE_REASON.replace("'", "&#x27;"));
  });

});
