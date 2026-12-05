import { describe, expect, it } from "vitest";
import type { UpdateCheck } from "@/lib/version/update-check-types";
import { checkToastText } from "./check-toast-text";

const check = (status: UpdateCheck["status"], message = "x") => ({ status, message }) as UpdateCheck;

describe("checkToastText", () => {
  it("says what happened", () => {
    expect(checkToastText({ check: check("up_to_date"), fresh: true })).toBe("Checked for updates");
    expect(checkToastText({ check: check("update_available"), fresh: true })).toBe("Checked for updates");
    expect(checkToastText({ check: check("up_to_date"), fresh: false })).toBe("Checked less than a minute ago");
    expect(checkToastText({ check: check("unavailable", "Couldn't reach GitHub. Try again later."), fresh: true })).toBe("Couldn't reach GitHub. Try again later.");
  });
});
