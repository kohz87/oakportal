import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PipelineCard } from "./PipelineCard";

vi.mock("./PipelineCardMenu", () => ({ PipelineCardMenu: () => null }));

describe("PipelineCard", () => {
  const render = (openTasks: number): string =>
    renderToStaticMarkup(<PipelineCard id="p1" name="Annual compliance" liveVersion={2} liveStages={[]} openTasks={openTasks} />);

  it("says one task in the singular", () => {
    const html = render(1);
    expect(html).toContain("live on 1 task");
    expect(html).not.toContain("1 tasks");
  });

  it("says zero tasks", () => {
    expect(render(0)).toContain("live on 0 tasks");
  });

  it("says the number of tasks in the plural", () => {
    expect(render(5)).toContain("live on 5 tasks");
  });
});
