import { describe, expect, it } from "vitest";
import { watchCalendarEscape } from "./watch-calendar-escape";

const keydown = (key: string) => Object.assign(new Event("keydown", { cancelable: true }), { key });

describe("watchCalendarEscape", () => {
  it("handles Escape first and stops it reaching a later bubble listener", () => {
    const target = new EventTarget();
    let escapes = 0;
    let later = 0;
    watchCalendarEscape(target, () => {
      escapes++;
    });
    target.addEventListener("keydown", () => {
      later++;
    });
    target.dispatchEvent(keydown("Escape"));
    expect(escapes).toBe(1);
    expect(later).toBe(0);
  });
  it("leaves other keys alone", () => {
    const target = new EventTarget();
    let escapes = 0;
    let later = 0;
    watchCalendarEscape(target, () => {
      escapes++;
    });
    target.addEventListener("keydown", () => {
      later++;
    });
    target.dispatchEvent(keydown("ArrowDown"));
    target.dispatchEvent(keydown("Enter"));
    expect(escapes).toBe(0);
    expect(later).toBe(2);
  });
  it("stops listening once the returned function is called", () => {
    const target = new EventTarget();
    let escapes = 0;
    const stop = watchCalendarEscape(target, () => {
      escapes++;
    });
    stop();
    target.dispatchEvent(keydown("Escape"));
    expect(escapes).toBe(0);
  });
});
