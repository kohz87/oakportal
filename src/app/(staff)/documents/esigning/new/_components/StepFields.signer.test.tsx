import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import type { FieldCanvasProps } from "./FieldCanvas";
import type { FieldToolsCardProps } from "./FieldToolsCard";
import { StepFields } from "./StepFields";

const seen = vi.hoisted(() => ({ canvas: null as unknown, tools: null as unknown }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<typeof import("@/components/ui")>()), useToast: () => ({ toast: () => {} }) }));
vi.mock("./FieldCanvas", () => ({ FieldCanvas: (props: unknown) => ((seen.canvas = props), null) }));
vi.mock("./FieldToolsCard", () => ({ FieldToolsCard: (props: unknown) => ((seen.tools = props), null) }));
vi.mock("./SelectedFieldCard", () => ({ SelectedFieldCard: () => null }));
vi.mock("./FieldActionBar", () => ({ FieldActionBar: () => null }));
vi.mock("./use-delete-field", () => ({ useDeleteField: () => () => {} }));
vi.mock("./PageThumbs", () => ({ PageThumbs: () => null }));

const signers = [["a", "Ana Lim"], ["b", "Ben Goh"]].map(([id, name]) => ({ id: id!, name: name!, role: "Director", email: id + "@example.test", address: "", contactId: null, officerId: null, group: "A" as const }));
const fieldOfA: WizardField = { key: "1", documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.05 }, required: true, label: "" };

function wizard(extra: Partial<WizardState> = {}) {
  let state: WizardState = {
    ...initialWizardState(null, null),
    envelopeId: "e1",
    step: 3,
    documents: [{ envelopeDocumentId: "d1", name: "Lease.pdf", pageCount: 1, hash: "zz", sourceLabel: "", sourceId: null, visibility: "EVERYONE", companyId: null }],
    signers,
    fields: [fieldOfA],
    selectedFieldKey: "1",
    activeSignerId: "a",
    ...extra,
  };
  const setFields = vi.fn((fields: WizardField[]) => {
    state = { ...state, fields };
  });
  const ctl = () =>
    ({
      state,
      busy: null,
      pickers: {},
      problems: [],
      canUndo: false,
      canRedo: false,
      setFields,
      latestFields: () => state.fields,
      update: (patch: Partial<WizardState>) => {
        state = { ...state, ...patch };
      },
      setError: vi.fn(),
    }) as never;
  const render = () => renderToStaticMarkup(<StepFields ctl={ctl()} />);
  return { render, setFields, state: () => state };
}

describe("choosing a signer on the fields step", () => {
  it("leaves the selected field with its signer; only the next field is for the new one", () => {
    const page = wizard();
    page.render();
    (seen.tools as FieldToolsCardProps).onActive("b");
    expect(page.setFields).not.toHaveBeenCalled();
    expect(page.state().fields).toEqual([fieldOfA]);
    expect(page.state().selectedFieldKey).toBe("1");

    page.render();
    (seen.canvas as FieldCanvasProps).onPlace({ x: 0.5, y: 0.5, width: 0.2, height: 0.05 });
    expect(page.state().fields.map((field) => field.signerId)).toEqual(["a", "b"]);
    expect(page.state().fields[0]).toEqual(fieldOfA);
  });

  it("places nothing once the tool is disarmed, and says what is armed until then", () => {
    const armed = wizard().render();
    expect(armed).toContain("Placing:");
    expect(armed).toContain("Signature for Ana Lim");

    const page = wizard({ tool: null });
    expect(page.render()).not.toContain("Placing:");
    expect((seen.canvas as FieldCanvasProps).tool).toBeNull();
    (seen.canvas as FieldCanvasProps).onPlace({ x: 0.5, y: 0.5, width: 0.2, height: 0.05 });
    expect(page.setFields).not.toHaveBeenCalled();
  });
});

describe("the fields step in the normal view", () => {
  it("has zoom out, zoom in and fit width without going full screen", () => {
    const html = wizard().render();
    expect(html).toContain('aria-label="Zoom out"');
    expect(html).toContain('aria-label="Zoom in"');
    expect(html).toContain("Fit width");
  });
});
