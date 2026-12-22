import { describe, expect, it } from "vitest";
import { FORM_SAVED_EVENT } from "./form-saved-event";
import { markDialogDirty } from "./mark-dialog-dirty";
import { watchTyped } from "./watch-typed";

// A stand-in panel (an event target) and fields that report which dialog they are in.
class Panel extends EventTarget {
  closest() {
    return null;
  }
}
const fieldIn = (panel: EventTarget, nested = false) =>
  Object.assign(new EventTarget(), { closest: (selector: string) => (selector === "form" ? {} : selector === "[role=dialog]" ? (nested ? {} : panel) : null) });
const typeInto = (panel: EventTarget, field: EventTarget) => {
  // events bubble from the field to the panel in a page; here the panel is handed the event with the field as its target
  const event = new Event("input");
  Object.defineProperty(event, "target", { value: field });
  panel.dispatchEvent(event);
};

describe("watchTyped", () => {
  it("remembers a change in a form field", () => {
    const panel = new Panel();
    const memory = { typed: false };
    watchTyped(panel, memory);
    typeInto(panel, fieldIn(panel));
    expect(memory.typed).toBe(true);
  });
  it("keeps what was typed after a failed save, and forgets only when a save has worked", () => {
    const panel = new Panel();
    const memory = { typed: false };
    watchTyped(panel, memory);
    typeInto(panel, fieldIn(panel));
    // the save fails: the form is reset or redrawn, but no saved event is sent
    panel.dispatchEvent(new Event("reset"));
    expect(memory.typed).toBe(true);
    // the person corrects it and saves
    typeInto(panel, fieldIn(panel));
    panel.dispatchEvent(new Event(FORM_SAVED_EVENT));
    expect(memory.typed).toBe(false);
    // a further edit counts again
    typeInto(panel, fieldIn(panel));
    expect(memory.typed).toBe(true);
  });
  // Regression: saving "Who files" on a deadline forgot a filing note typed in the form beside it.
  it("saving one form keeps what was typed in another, until that one is saved or gone", () => {
    const panel = new Panel();
    const memory = { typed: false };
    watchTyped(panel, memory);
    const formIn = () => {
      const form = { isConnected: true };
      return { form, field: Object.assign(new EventTarget(), { closest: (selector: string) => (selector === "form" ? form : selector === "[role=dialog]" ? panel : null) }) };
    };
    const save = (field: EventTarget) => {
      const event = new Event(FORM_SAVED_EVENT);
      Object.defineProperty(event, "target", { value: field });
      panel.dispatchEvent(event);
    };
    const [note, filer] = [formIn(), formIn()];
    typeInto(panel, note.field);
    typeInto(panel, filer.field);
    save(filer.field);
    expect(memory.typed).toBe(true);
    save(note.field);
    expect(memory.typed).toBe(false);
    typeInto(panel, note.field);
    note.form.isConnected = false;
    save(filer.field);
    expect(memory.typed).toBe(false);
  });
  it("ignores changes made in a dialog opened inside the panel", () => {
    const panel = new Panel();
    const memory = { typed: false };
    watchTyped(panel, memory);
    typeInto(panel, fieldIn(panel, true));
    expect(memory.typed).toBe(false);
  });
  it("remembers a change reported by hand (a drawn signature, a picked chip)", () => {
    const panel = new Panel();
    const memory = { typed: false };
    watchTyped(panel, memory);
    markDialogDirty(panel as unknown as Element);
    expect(memory.typed).toBe(true);
  });
  it("stops watching when told to", () => {
    const panel = new Panel();
    const memory = { typed: false };
    const stop = watchTyped(panel, memory);
    stop();
    typeInto(panel, fieldIn(panel));
    expect(memory.typed).toBe(false);
  });
});
