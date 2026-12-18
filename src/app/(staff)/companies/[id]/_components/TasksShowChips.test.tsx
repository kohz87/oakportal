import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TasksShowChips } from "./TasksShowChips";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => undefined }) }));

describe("TasksShowChips", () => {
  it("offers Open, Done and All in a group named Show tasks, with the current one pressed", () => {
    const html = renderToStaticMarkup(<TasksShowChips companyId="c1" show="done" />);
    expect(html).toContain('aria-label="Show tasks"');
    expect(html).toMatch(/aria-pressed="false"[^>]*>Open</);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Done</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>All</);
  });
});
