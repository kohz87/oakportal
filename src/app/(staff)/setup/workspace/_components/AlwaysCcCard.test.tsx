import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlwaysCcCard } from "./AlwaysCcCard";

// Stand-ins for React's hooks, so the card can be called again after each change.
const hooks = vi.hoisted(() => ({ cells: [] as unknown[], index: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = hooks.index++;
    if (!(at in hooks.cells)) hooks.cells[at] = initial;
    return [hooks.cells[at], (next: unknown) => (hooks.cells[at] = next)];
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui", () => ({ Button: "button", Card: "section", Field: "label", ListRow: "div", TextInput: "input", useToast: () => ({ toast: vi.fn() }) }));
vi.mock("../actions/save-always-cc-action", () => ({
  saveAlwaysCcAction: async () => {
    throw new Error("offline");
  },
}));

type Node = ReactElement<Record<string, unknown> & { children?: unknown }>;

describe("AlwaysCcCard", () => {
  const render = () => {
    hooks.index = 0;
    return AlwaysCcCard({ emails: [] }) as unknown as Node;
  };
  const all = (node: unknown): Node[] => {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object") return [];
    return [node as Node, ...all((node as Node).props.children)];
  };

  beforeEach(() => {
    hooks.cells = [];
  });

  it("says the list was not saved, and can be used again, when the save cannot be sent", async () => {
    const input = () => all(render()).find((node) => node.props.type === "email")!;
    (input().props.onChange as (event: unknown) => void)({ target: { value: "file@kopi.example" } });
    const form = all(render()).find((node) => node.type === "form")!;
    await (form.props.onSubmit as (event: unknown) => Promise<void>)({ preventDefault: () => {} });
    const after = all(render());
    expect(after.find((node) => node.props.role === "alert")!.props.children).toBe("The list could not be saved. Check your connection and try again.");
    expect(after.find((node) => node.props.type === "submit")!.props.disabled).toBe(false);
  });
});
