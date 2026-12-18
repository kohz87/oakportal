import { describe, expect, it } from "vitest";
import { decideSsicKey } from "./decide-ssic-key";

const OPTIONS = [
  { code: "62011", description: "ZZ UX TEST Software development" },
  { code: "62012", description: "ZZ UX TEST Programming" },
];

describe("decideSsicKey", () => {
  it("Enter with nothing highlighted never submits the page: it applies the leave rule", () => {
    expect(decideSsicKey("Enter", { open: true, active: -1, options: OPTIONS })).toEqual({ step: "leave", prevent: true });
  });

  it("Enter takes the highlighted code and never submits", () => {
    expect(decideSsicKey("Enter", { open: true, active: 1, options: OPTIONS })).toEqual({ step: "choose", prevent: true, option: OPTIONS[1] });
  });

  it("Tab takes the highlighted code and lets focus move on", () => {
    expect(decideSsicKey("Tab", { open: true, active: 0, options: OPTIONS })).toEqual({ step: "choose", prevent: false, option: OPTIONS[0] });
  });

  it("Tab with nothing highlighted is left to the leave rule", () => {
    expect(decideSsicKey("Tab", { open: true, active: -1, options: OPTIONS })).toEqual({ step: "none", prevent: false });
  });

  it("Escape closes the list; a closed list does nothing for any key", () => {
    expect(decideSsicKey("Escape", { open: true, active: -1, options: [] })).toEqual({ step: "escape", prevent: true });
    expect(decideSsicKey("Enter", { open: false, active: -1, options: OPTIONS })).toEqual({ step: "none", prevent: false });
  });
});
