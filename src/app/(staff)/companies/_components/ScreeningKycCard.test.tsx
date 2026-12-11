import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ScreeningKycCard } from "./ScreeningKycCard";

const state = vi.hoisted(() => ({
  summary: { possible: [] as { id: string; name: string }[], highRiskCount: 0, screened: false },
}));

vi.mock("@/server/companies/get-screening-summary", () => ({ getScreeningSummary: async () => state.summary }));

async function render() {
  return renderToStaticMarkup(await ScreeningKycCard({ ctx: {} as never }));
}

beforeEach(() => {
  state.summary = { possible: [], highRiskCount: 0, screened: false };
});

describe("ScreeningKycCard", () => {
  it("says no screening has run yet when no company has been screened", async () => {
    const html = await render();
    expect(html).toContain("No screening has run yet");
    expect(html).not.toContain(">None<");
  });

  it("shows None when screening has run and nothing is possible", async () => {
    state.summary.screened = true;
    const html = await render();
    expect(html).toContain(">None<");
    expect(html).not.toContain("No screening has run yet");
  });

  it("lists the possible matches by name", async () => {
    state.summary.possible = [{ id: "c1", name: "Meranti Bio Labs" }];
    const html = await render();
    expect(html).toContain("Meranti Bio Labs");
    expect(html).not.toContain("No screening has run yet");
  });
});
