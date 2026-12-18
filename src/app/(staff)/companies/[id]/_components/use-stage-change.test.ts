import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useStageChange } from "./use-stage-change";

// The server action reaches the database when imported; these tests only read the hook's first render.
vi.mock("../actions/set-company-stage-action", () => ({ setCompanyStageAction: vi.fn() }));
vi.mock("@/components/ui", () => ({ useToast: () => ({ toast: () => undefined }) }));

type Hook = ReturnType<typeof useStageChange>;

// Renders a harness that keeps the hook's result, so the first render can be read without a DOM.
function readHook(companyId: string, stage: string): Hook {
  let seen: Hook | null = null;
  function Harness() {
    seen = useStageChange(companyId, stage);
    return null;
  }
  renderToStaticMarkup(createElement(Harness));
  if (!seen) throw new Error("the hook did not render");
  return seen;
}

describe("useStageChange", () => {
  it("labels a stage with its step label and leaves an unknown value as it is", () => {
    const hook = readHook("c1", "ACTIVE");
    expect(hook.labelOf("ACTIVE")).toBe("Active");
    expect(hook.labelOf("ZZ")).toBe("ZZ");
  });

  it("starts with no pending change, no error and no strong warning", () => {
    const hook = readHook("c1", "PROSPECT");
    expect(hook.target).toBeNull();
    expect(hook.pending).toBe(false);
    expect(hook.error).toBeNull();
    expect(hook.strong).toBe(false);
  });
});
