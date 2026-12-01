import { describe, expect, it } from "vitest";
import { readStageForm } from "./read-stage-form";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("readStageForm", () => {
  it("reads a good stage", () => {
    const read = readStageForm(form({ name: "Collect papers", actionType: "MANUAL", limitDays: "5", checklist: "One\nTwo" }));
    expect(read.errors).toEqual({});
    expect(read.input).toMatchObject({ name: "Collect papers", actionType: "MANUAL", limitDays: 5 });
  });
  it("reports a blank name and a bad time limit together, named as the form names them", () => {
    const read = readStageForm(form({ name: "", actionType: "MANUAL", limitDays: "-3" }));
    expect(read.input).toBeNull();
    expect(Object.keys(read.errors).sort()).toEqual(["limitDays", "name"]);
    expect(read.errors.limitDays).toEqual(["Use a whole number of days from 1 to 365, or leave it blank."]);
  });
  it("reports an unknown stage type", () => {
    expect(readStageForm(form({ name: "x", actionType: "NOPE" })).errors.actionType).toBeTruthy();
  });
});
