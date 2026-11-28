import { describe, expect, it } from "vitest";
import { companyPickerKeyAction } from "./company-picker-key-action";

describe("companyPickerKeyAction", () => {
  it("lets Enter submit the form while the list is closed", () => {
    expect(companyPickerKeyAction("Enter", false)).toBe("pass");
  });
  it("picks the highlighted company with Enter while the list is open", () => {
    expect(companyPickerKeyAction("Enter", true)).toBe("choose");
  });
  it("opens and moves with the arrow keys, closes with Escape only when open", () => {
    expect(companyPickerKeyAction("ArrowDown", false)).toBe("move");
    expect(companyPickerKeyAction("ArrowUp", true)).toBe("move");
    expect(companyPickerKeyAction("Escape", true)).toBe("close");
    expect(companyPickerKeyAction("Escape", false)).toBe("pass");
  });
});
