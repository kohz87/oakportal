import { describe, expect, it } from "vitest";
import { readContactForm } from "./read-contact-form";

describe("readContactForm", () => {
  it("trims text and reads missing fields as empty strings", () => {
    const form = new FormData();
    form.set("fullName", "  Mei Ling Tan  ");
    form.set("email", " mei.ling@example.test ");
    const values = readContactForm(form);
    expect(values.fullName).toBe("Mei Ling Tan");
    expect(values.email).toBe("mei.ling@example.test");
    expect(values.phone).toBe("");
    expect(values.purposes).toEqual([]);
  });

  it("reads the saved email and phone the edit form was opened on", () => {
    const form = new FormData();
    form.set("emailDetailId", "d1");
    form.set("emailSaved", " old@example.test ");
    const values = readContactForm(form);
    expect(values.emailDetailId).toBe("d1");
    expect(values.emailSaved).toBe("old@example.test");
    expect(values.phoneDetailId).toBe("");
  });

  it("keeps every non-empty purpose and drops blanks", () => {
    const form = new FormData();
    form.append("purposes", "Finance matters");
    form.append("purposes", "");
    form.append("purposes", "HR matters");
    expect(readContactForm(form).purposes).toEqual(["Finance matters", "HR matters"]);
  });
});
