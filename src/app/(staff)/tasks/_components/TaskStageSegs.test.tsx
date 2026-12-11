import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaskStageSegs } from "./TaskStageSegs";

describe("TaskStageSegs", () => {
  const countSegments = (html: string): number => (html.match(/<i /g) ?? []).length;
  const countClass = (html: string, className: string): number => (html.match(new RegExp(`class="${className}"`, "g")) ?? []).length;

  it("draws one segment per stage, with the stage reached in the label", () => {
    const html = renderToStaticMarkup(<TaskStageSegs position={2} total={3} completed={false} status="IN_PROGRESS" />);
    expect(countSegments(html)).toBe(3);
    expect(html).toContain('aria-label="Stage 2 of 3"');
    expect(countClass(html, "d")).toBe(1);
    expect(countClass(html, "c")).toBe(1);
    expect(countClass(html, "")).toBe(1);
  });

  it("fills every segment when the task is completed", () => {
    const html = renderToStaticMarkup(<TaskStageSegs position={3} total={3} completed status="COMPLETED" />);
    expect(countClass(html, "d")).toBe(3);
    expect(html).toContain('aria-label="Stage 3 of 3"');
  });

  it("draws nothing when there are no stages", () => {
    const html = renderToStaticMarkup(<TaskStageSegs position={null} total={0} completed={false} status="NOT_STARTED" />);
    expect(html).toBe("");
  });

  it("uses eight segments for twelve stages, filled in proportion", () => {
    const html = renderToStaticMarkup(<TaskStageSegs position={9} total={12} completed={false} status="IN_PROGRESS" />);
    expect(countSegments(html)).toBe(8);
    expect(html).toContain('aria-label="Stage 9 of 12"');
    expect(countClass(html, "d")).toBe(5);
    expect(countClass(html, "c")).toBe(1);
    expect(countClass(html, "")).toBe(2);
  });

  it("marks the current segment as held when the task waits on the client", () => {
    const html = renderToStaticMarkup(<TaskStageSegs position={2} total={4} completed={false} status="WAITING_ON_CLIENT" />);
    expect(html).toContain('class="c w"');
  });
});
