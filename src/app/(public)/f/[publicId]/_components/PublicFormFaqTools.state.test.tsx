import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { PublicFormFaqTools } from "./PublicFormFaqTools";
import { keepEnterFromSubmitting } from "./keep-enter-from-submitting";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  const { mockReactHooks } = await import("../../../../../../tests/helpers/mock-react-hooks");
  return mockReactHooks(react, slots);
});
vi.mock("@/components/ui", () => ({ Button: () => null, Field: () => null, TextInput: () => null }));

// The search box must not let Enter submit the surrounding form.
describe("PublicFormFaqTools search box", () => {
  beforeEach(() => {
    slots.values.length = 0;
    vi.stubGlobal("window", { setTimeout: () => 1, clearTimeout: () => undefined });
  });
  const render = () => {
    slots.next = 0;
    return PublicFormFaqTools({ search: true, targetId: "faq" });
  };

  it("hands Enter to the keep-enter handler", () => {
    render();
    const input = findElements(render(), (element) => element.props.type === "search")[0]!;
    expect(input.props.onKeyDown).toBe(keepEnterFromSubmitting);
  });
});
