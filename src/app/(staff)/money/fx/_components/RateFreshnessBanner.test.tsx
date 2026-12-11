import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RateFreshnessBanner } from "./RateFreshnessBanner";
import { SYNC_UNAVAILABLE_REASON } from "./SyncButtons";

const escaped = SYNC_UNAVAILABLE_REASON.replace("'", "&#x27;");

describe("RateFreshnessBanner", () => {
  it("with no MAS rates says once that they can't be fetched", () => {
    const html = renderToStaticMarkup(<RateFreshnessBanner freshness={{ latestMasDayKey: null, lastImportedAt: null }} todayDayKey="2026-12-12" />);
    expect(html).toContain("There are no MAS rates");
    expect(html.split(escaped).length).toBe(2);
    expect(html).not.toContain("Add a manual rate for any currency");
    expect(html).not.toContain("have been imported yet");
  });

  it("does not say the rates can't be fetched when there are MAS rates", () => {
    const html = renderToStaticMarkup(
      <RateFreshnessBanner freshness={{ latestMasDayKey: "2026-11-30", lastImportedAt: "2026-12-01T00:00:00.000Z" }} todayDayKey="2026-12-12" />,
    );
    expect(html).not.toContain(escaped);
  });
});
