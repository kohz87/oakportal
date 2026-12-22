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

  it("moves on with the page's own save, and not when the page is refreshed with somebody else's", () => {
    expect(render(4).version).toBe(4);
    expect(render(9).version).toBe(4);
    render(9).moveOn(5);
    expect(render(9).version).toBe(5);
  });
});
