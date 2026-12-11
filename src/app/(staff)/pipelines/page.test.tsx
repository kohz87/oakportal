import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/pipelines/list-pipelines", () => ({
  listPipelines: async () => [
    { id: "p1", name: "Old onboarding", description: null, liveVersion: null, createdAt: new Date("2026-11-01T00:00:00Z") },
  ],
}));
vi.mock("@/server/pipelines/get-pipeline", () => ({ getPipeline: vi.fn() }));
vi.mock("@/server/pipelines/get-pipelines-health", () => ({ getPipelinesHealth: vi.fn() }));
vi.mock("@/server/pipelines/list-live-stages", () => ({ listLiveStages: vi.fn() }));
vi.mock("./_components/ArchivedPipelineList", () => ({ ArchivedPipelineList: () => <div data-archived-list /> }));
vi.mock("./_components/NewPipelineButton", () => ({ NewPipelineButton: () => null }));
vi.mock("./_components/DuplicatePipelineButton", () => ({ DuplicatePipelineButton: () => null }));
vi.mock("./_components/PipelineBuilder", () => ({ PipelineBuilder: () => null }));
vi.mock("./_components/PipelineCard", () => ({ PipelineCard: () => null }));
vi.mock("./_components/PipelineChartCard", () => ({ PipelineChartCard: () => null }));

describe("pipelines page, archived view", () => {
  const render = async (): Promise<string> => renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ show: "archived" }) }));

  it("explains that archived pipelines are not offered for new tasks", async () => {
    const html = await render();
    expect(html).toContain("Archived pipelines are not offered for new tasks; tasks already on them keep working.");
    expect(html).not.toContain("Reusable stage templates");
  });

  it("leads back to the live pipelines above the archived list", async () => {
    const html = await render();
    const back = html.indexOf("Back to live pipelines");
    expect(back).toBeGreaterThan(-1);
    expect(back).toBeLessThan(html.indexOf("data-archived-list"));
  });
});
