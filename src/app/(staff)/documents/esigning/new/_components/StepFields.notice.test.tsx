import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { FieldToolsCardProps } from "./FieldToolsCard";
import { StepFields } from "./StepFields";
import type { UndoRedoButtonsProps } from "./UndoRedoButtons";
import type { FieldKeysInput } from "./use-field-keys";

// State is kept between static renders, so what a press changes shows in the next render.
const seen = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, tools: null as unknown, keys: null as unknown }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const slot = seen.next++;
    if (slot >= seen.slots.length) seen.slots.push(initial);
    return [seen.slots[slot], (value: unknown) => (seen.slots[slot] = value)];
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<typeof import("@/components/ui")>()), useToast: () => ({ toast: () => {} }) }));
vi.mock("./FieldCanvas", () => ({ FieldCanvas: () => null }));
vi.mock("./FieldToolsCard", () => ({ FieldToolsCard: (props: unknown) => ((seen.tools = props), null) }));
vi.mock("./use-field-keys", () => ({ useFieldKeys: (input: unknown) => (seen.keys = input) }));
vi.mock("./use-delete-field", () => ({ useDeleteField: () => () => {} }));
vi.mock("./PageThumbs", () => ({ PageThumbs: () => null }));

const LINE = "Placed 4 fields; check them before sending.";
const undo = vi.fn();
const redo = vi.fn();
const ctl = {
  state: { ...initialWizardState(null, null), envelopeId: "e1", step: 3, documents: [{ envelopeDocumentId: "d1", name: "Lease.pdf", pageCount: 1 }] },
  busy: null,
  pickers: {},
  problems: [],
  canUndo: true,
  canRedo: true,
  undo,
  redo,
  autoPlace: async () => LINE,
} as never;

describe("the auto-place line on step 3", () => {
  const render = () => {
    seen.next = 0;
    renderToStaticMarkup(<StepFields ctl={ctl} />);
    return seen.tools as FieldToolsCardProps;
  };
  it("says how the fields came to their places before the step was opened, until something else is said", async () => {
    const NOTE = "These places are suggested. Check each one before you send.";
    const noted = { ...(ctl as object), placesNote: NOTE } as never;
    const show = () => {
      seen.next = 0;
      renderToStaticMarkup(<StepFields ctl={noted} />);
      return seen.tools as FieldToolsCardProps;
    };
    expect(show().notice).toBe(NOTE);
    show().onAutoPlace();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(show().notice).toBe(LINE);
  });

  it("passes the AI connector facts from the pickers to the Place fields card", () => {
    const withPickers = { ...(ctl as object), pickers: { aiOn: false, aiNeedsDefault: true, canSetUpConnectors: true } } as never;
    seen.next = 0;
    renderToStaticMarkup(<StepFields ctl={withPickers} />);
    const tools = seen.tools as FieldToolsCardProps;
    expect([tools.aiOn, tools.aiNeedsDefault, tools.canSetUpConnectors]).toEqual([false, true, true]);
  });

  const buttons = (tools: FieldToolsCardProps) => (isValidElement<UndoRedoButtonsProps>(tools.actions) ? tools.actions.props : null)!;

  beforeEach(() => {
    seen.slots.length = 0;
  });

  async function placed() {
    render().onAutoPlace();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const tools = render();
    expect(tools.notice).toBe(LINE);
    return tools;
  }

  it.each([
    ["the Undo button", (tools: FieldToolsCardProps) => buttons(tools).onUndo(), undo],
    ["the Redo button", (tools: FieldToolsCardProps) => buttons(tools).onRedo(), redo],
    ["Ctrl+Z", () => (seen.keys as FieldKeysInput).onUndo(), undo],
    ["Ctrl+Shift+Z", () => (seen.keys as FieldKeysInput).onRedo(), redo],
  ])("goes away after %s", async (_name, press, step) => {
    const tools = await placed();
    step.mockClear();
    press(tools);
    expect(step).toHaveBeenCalledTimes(1);
    expect(render().notice).toBeNull();
  });
});
