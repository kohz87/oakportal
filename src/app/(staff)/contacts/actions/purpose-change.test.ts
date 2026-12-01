import { describe, expect, it } from "vitest";
import { purposeChange } from "./purpose-change";
import type { ContactFormValues } from "./read-contact-form";

const values = (purposes: string[], purposesSaved?: string[], email = "a@example.com"): ContactFormValues => ({
  contactId: "c", contactType: "INDIVIDUAL", fullName: "A", nationality: "", identificationType: "", idNumber: "", email, phone: "", purposes, purposesSaved,
});
const managed = ["Finance matters", "HR matters"];

describe("purposeChange", () => {
  it("adds a newly ticked purpose and removes an unticked one, and sends every tick", () => {
    expect(purposeChange(values(["HR matters"], ["Finance matters"]))).toEqual({ add: ["HR matters"], remove: ["Finance matters"], all: ["HR matters"], managed });
  });
  it("changes nothing when the ticks are as they were", () => {
    expect(purposeChange(values(["HR matters"], ["HR matters"]))).toEqual({ add: [], remove: [], all: ["HR matters"], managed });
  });
  it("is undefined when both the email and the phone are blank: the boxes are off and post nothing, which is not unticking them", () => {
    expect(purposeChange(values([], ["Finance matters"], ""))).toBeUndefined();
  });
  it("is undefined when the form did not send the saved ticks", () => {
    expect(purposeChange(values(["HR matters"]))).toBeUndefined();
  });
});
