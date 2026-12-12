import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveSignerEmailAction } from "../actions/save-signer-email-action";
import type { WizardSigner } from "../_lib/wizard-types";
import { SignerEditForm } from "./SignerEditForm";

// Stand-ins for React's hooks, so the form can be called again after each change.
const hooks = vi.hoisted(() => ({ cells: [] as unknown[], index: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = hooks.index++;
    if (!(at in hooks.cells)) hooks.cells[at] = initial;
    return [hooks.cells[at], (next: unknown) => (hooks.cells[at] = next)];
  },
  useId: () => "name",
  useRef: (value: unknown) => ({ current: value }),
  useEffect: (effect: () => void) => {
    if (typeof document !== "undefined") effect();
  },
}));
vi.mock("../actions/save-signer-email-action", () => ({ saveSignerEmailAction: vi.fn(async () => ({ ok: true })) }));

const signer: WizardSigner = { id: "r1", name: "Mei Ling", role: "Director", email: "mei@kopi.example", address: "", contactId: "c1", officerId: null, group: "A" };
const other: WizardSigner = { ...signer, id: "r2", name: "Ravi Kumar", email: "ravi@kopi.example", contactId: "c2" };

type Node = ReactElement<Record<string, unknown> & { children?: unknown }>;

describe("SignerEditForm", () => {
  const onSave = vi.fn();
  const onPending = vi.fn();
  const render = () => {
    hooks.index = 0;
    return SignerEditForm({ signer, others: [signer, other], onSave, onCancel: () => {}, onPending }) as unknown as Node;
  };
  const all = (node: unknown): Node[] => {
    if (Array.isArray(node)) return node.flatMap(all);
    if (!node || typeof node !== "object") return [];
    return [node as Node, ...all((node as Node).props.children)];
  };
  const typeEmail = (value: string) => {
    const input = all(render()).find((node) => node.props.type === "email")!;
    (input.props.onChange as (event: unknown) => void)({ currentTarget: { value } });
  };
  const tickSave = () => {
    const box = all(render()).find((node) => node.props.type === "checkbox")!;
    (box.props.onChange as (event: unknown) => void)({ currentTarget: { checked: true } });
  };
  const submit = async () => {
    (render().props.onSubmit as (event: unknown) => void)({ preventDefault: () => {} });
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  beforeEach(() => {
    hooks.cells = [];
    onSave.mockClear();
    onPending.mockClear();
    vi.mocked(saveSignerEmailAction).mockClear();
    vi.stubGlobal("document", { getElementById: () => null });
  });

  it("is not pending until something differs from the signer", () => {
    render();
    expect(onPending).toHaveBeenLastCalledWith(false);
    typeEmail("new@kopi.example");
    render();
    expect(onPending).toHaveBeenLastCalledWith(true);
  });

  it("refuses an email another signer uses, without writing to Contacts", async () => {
    tickSave();
    typeEmail("RAVI@kopi.example");
    await submit();
    expect(saveSignerEmailAction).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("says so and can be used again when the contact save cannot be sent", async () => {
    vi.mocked(saveSignerEmailAction).mockRejectedValueOnce(new Error("offline"));
    tickSave();
    typeEmail("new@kopi.example");
    await submit();
    const nodes = all(render());
    expect(nodes.find((node) => node.props.role === "alert")!.props.children).toBe(
      "The email could not be saved to Contacts. Check your connection and try again.",
    );
    expect(nodes.find((node) => node.props.type === "submit")!.props.disabled).toBe(false);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves a new email to the contact only when the box is ticked", async () => {
    typeEmail("new@kopi.example");
    await submit();
    expect(saveSignerEmailAction).not.toHaveBeenCalled();
    tickSave();
    await submit();
    expect(saveSignerEmailAction).toHaveBeenCalledWith({ contactId: "c1", email: "new@kopi.example" });
    expect(onSave).toHaveBeenLastCalledWith({ name: "Mei Ling", role: "Director", email: "new@kopi.example" });
  });
});
