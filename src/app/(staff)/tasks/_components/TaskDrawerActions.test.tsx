import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The action buttons import server actions that reach the database; none runs in a static render.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
const { TaskDrawerActions } = await import("./TaskDrawerActions");

const render = (status: string) => renderToStaticMarkup(<TaskDrawerActions taskId="t1" status={status} current={null} isLast={false} />);

describe("TaskDrawerActions", () => {
  it("shows Open task page as a labelled button, not inside the More menu", () => {
    const html = render("IN_PROGRESS");
    const link = html.indexOf("Open task page");
    expect(link).toBeGreaterThan(-1);
    expect(link).toBeLessThan(html.indexOf("More"));
    expect(html).toContain('href="/tasks/t1"');
  });

  it("sets Cancel and Mark failed apart from Pause with a divider", () => {
    const html = render("IN_PROGRESS");
    const pause = html.indexOf("Pause");
    const divider = html.indexOf('role="separator"');
    const cancel = html.indexOf("Cancel task");
    expect(pause).toBeGreaterThan(-1);
    expect(divider).toBeGreaterThan(pause);
    expect(cancel).toBeGreaterThan(divider);
  });

  it("leaves out the More menu when it would be empty", () => {
    const html = render("COMPLETED");
    expect(html).toContain("Open task page");
    expect(html).not.toContain("More");
  });
});
