import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const work = readFileSync(join(__dirname, "work.css"), "utf8");

// Layout rules in plain CSS that the work screens rely on.
describe("work screen layout rules", () => {
  it("lets the task board footer wrap so an owner name keeps one line", () => {
    expect(work).toContain(".board-foot{display:flex;flex-wrap:wrap;");
  });
  it("lets the overdue pill and its date wrap on phones", () => {
    expect(work).toContain(".due-set{display:inline-flex;align-items:center;gap:2px 6px}");
    expect(work).toContain("@media(max-width:640px){.due-set{flex-wrap:wrap}");
  });
  it("gives long pills in the Services and Deadlines phone cards the full row", () => {
    expect(work).toContain('.svc-table table.t td[data-l="Warnings"]:has(.pill)');
    expect(work).toContain('.dl-table table.t td[data-l="Period"]:has(.pill)');
    expect(work).toContain('.dl-table table.t td[data-l="Status"]:has(.pill)');
    expect(work).toContain("{grid-column:1/-1}}");
  });
});
