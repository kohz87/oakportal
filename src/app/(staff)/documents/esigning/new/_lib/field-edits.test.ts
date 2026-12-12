import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WizardControls } from "../_components/wizard-controls";
import { fieldEdits } from "./field-edits";
import { overlappingFields } from "./overlapping-fields";
import type { FieldKind, WizardField } from "./wizard-types";

const f = (key: string, extra: Partial<WizardField> = {}): WizardField => ({ key, documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });

describe("fieldEdits", () => {
  let list: WizardField[];
  let state: { fields: WizardField[]; selectedFieldKey: string | null; tool: FieldKind | null };
  let ctl: {
    state: typeof state;
    latestFields: () => WizardField[];
    setFields: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    setError: ReturnType<typeof vi.fn>;
  };
  let at: { documentId: string; page: number; pageCount: number; signerId: string | null };

  beforeEach(() => {
    list = [f("1")];
    state = { fields: list, selectedFieldKey: "1", tool: "SIGNATURE" };
    ctl = {
      state,
      latestFields: () => list,
      setFields: vi.fn((next: WizardField[]) => {
        list = next;
      }),
      update: vi.fn(),
      setError: vi.fn(),
    };
    at = { documentId: "d1", page: 1, pageCount: 3, signerId: "b" };
  });

  const edits = () => fieldEdits(ctl as unknown as WizardControls, at);
  const box = { x: 0.5, y: 0.5, width: 0.1, height: 0.1 };

  it("placeAt adds a field for the signer on the page and leaves field 1 as it was", () => {
    edits().placeAt(box);
    expect(list).toHaveLength(2);
    expect(list[0]).toEqual(f("1"));
    expect(list[1]).toMatchObject({ signerId: "b", documentId: "d1", page: 1, kind: "SIGNATURE" });
    expect(ctl.setFields).toHaveBeenCalledWith(list, true);
    expect(ctl.update).toHaveBeenCalledWith({ selectedFieldKey: list[1].key, activeSignerId: "b" });
  });

  it("placeAt does nothing when no tool is armed", () => {
    state.tool = null;
    edits().placeAt(box);
    expect(ctl.setFields).not.toHaveBeenCalled();
  });

  it("placeAt sets an error when no signer is chosen", () => {
    at.signerId = null;
    edits().placeAt(box);
    expect(ctl.setError).toHaveBeenCalledWith("Pick a signer first");
    expect(ctl.setFields).not.toHaveBeenCalled();
  });

  it("pressing Enter twice with a signature armed leaves two boxes that do not overlap", () => {
    list = [];
    const e = edits();
    e.placeCentre();
    e.placeCentre();
    expect(list).toHaveLength(2);
    expect(overlappingFields(list).size).toBe(0);
  });

  it("a date placed by Enter after a signature does not cover it", () => {
    list = [];
    edits().placeCentre();
    state.tool = "DATE_SIGNED";
    edits().placeCentre();
    expect(overlappingFields(list).size).toBe(0);
  });

  it("keeps placing clear boxes inside the page after the middle column is full", () => {
    list = [];
    const e = edits();
    for (let i = 0; i < 20; i++) e.placeCentre();
    expect(overlappingFields(list).size).toBe(0);
    expect(list.every((field) => field.rect.x >= 0 && field.rect.y >= 0 && field.rect.x + field.rect.width <= 1 && field.rect.y + field.rect.height <= 1)).toBe(true);
  });

  it("falls back to the centre when the page is full", () => {
    list = [f("full", { rect: { x: 0, y: 0, width: 1, height: 1 } })];
    edits().placeCentre();
    expect(list[1].rect.x).toBeCloseTo(0.35);
    expect(list[1].rect.y).toBeCloseTo(0.465);
  });

  it("duplicate adds a copy and selects it", () => {
    edits().duplicate();
    expect(list).toHaveLength(2);
    expect(ctl.update).toHaveBeenCalledWith({ selectedFieldKey: list[1].key });
    expect(ctl.setFields).toHaveBeenLastCalledWith(list, true);
  });

  it("copyToAllPages adds the copies, saves them and returns how many", () => {
    expect(edits().copyToAllPages()).toBe(2);
    expect(ctl.setFields).toHaveBeenLastCalledWith(list, true);
    expect(list).toHaveLength(3);
  });

  it("copyToAllPages returns 0 when every other page already has the field", () => {
    edits().copyToAllPages();
    expect(edits().copyToAllPages()).toBe(0);
  });

  it("copyToAllPages refuses to go over 1,000 fields", () => {
    list = Array.from({ length: 1000 }, (_, i) => f(String(i)));
    state.selectedFieldKey = "0";
    expect(edits().copyToAllPages()).toBeNull();
    expect(ctl.setError).toHaveBeenCalledWith("That would be more than 1,000 fields.");
    expect(ctl.setFields).not.toHaveBeenCalled();
  });

  it("nudge saves nothing, two nudges add up, and endNudge saves the nudged list once", () => {
    const e = edits();
    e.nudge(0.01, 0);
    e.nudge(0.01, 0);
    expect(ctl.setFields).toHaveBeenCalledTimes(2);
    expect(ctl.setFields.mock.calls.every(([, save]) => save === false)).toBe(true);
    expect(list[0].rect.x).toBeCloseTo(0.12);
    e.endNudge();
    expect(ctl.setFields).toHaveBeenLastCalledWith(list, true);
    expect(list[0].rect.x).toBeCloseTo(0.12);
  });

  it("does nothing to a selected field when nothing is selected", () => {
    state.selectedFieldKey = null;
    edits().duplicate();
    expect(ctl.setFields).not.toHaveBeenCalled();
  });
});
