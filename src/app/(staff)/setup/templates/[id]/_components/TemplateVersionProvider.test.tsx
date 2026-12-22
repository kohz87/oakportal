import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { TemplateVersionToken } from "./template-version-context";
import { TemplateVersionProvider } from "./TemplateVersionProvider";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return { ...stubReactHooks(await original<typeof import("react")>(), hooks), useMemo: (make: () => unknown) => make() };
});

describe("TemplateVersionProvider", () => {
  const render = (version: number) => {
    hooks.next = 0;
    return (TemplateVersionProvider({ version, children: null }) as ReactElement<{ value: TemplateVersionToken }>).props.value;
  };

  it("moves on with the page's own save, and not when the page is refreshed with somebody else's", async () => {
    expect(render(4).version).toBe(4);
    expect(render(9).version).toBe(4);
    const carried: number[] = [];
    const save = () => render(9).save(async (seen) => (carried.push(seen), seen + 1), (made) => made);
    // Two parts of the page saving at once, drawn before either is done.
    await Promise.all([save(), save()]);
    expect(carried).toEqual([4, 5]);
    expect(render(9).version).toBe(6);
  });
});
