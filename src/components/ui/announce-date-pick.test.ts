import { afterEach, describe, expect, it, vi } from "vitest";
import { announceDatePick } from "./announce-date-pick";

describe("announceDatePick", () => {
  afterEach(() => vi.useRealTimers());
  it("sends input and then change after one tick, from the hidden field when there is one", () => {
    vi.useFakeTimers();
    const hidden = new EventTarget();
    const wrapper = new EventTarget();
    const heard: string[] = [];
    for (const type of ["input", "change"]) hidden.addEventListener(type, () => heard.push("hidden " + type));
    for (const type of ["input", "change"]) wrapper.addEventListener(type, () => heard.push("wrapper " + type));
    announceDatePick(hidden, wrapper);
    expect(heard).toEqual([]);
    vi.runAllTimers();
    expect(heard).toEqual(["hidden input", "hidden change"]);
  });
  it("also sends a change from the hidden list, the one React's onChange on a parent hears, after the others", () => {
    vi.useFakeTimers();
    const heard: string[] = [];
    const [hidden, wrapper, listed] = ["hidden", "wrapper", "listed"].map((name) => {
      const target = new EventTarget();
      for (const type of ["input", "change"]) target.addEventListener(type, () => heard.push(name + " " + type));
      return target;
    });
    announceDatePick(hidden!, wrapper!, listed);
    announceDatePick(null, wrapper!, listed);
    vi.runAllTimers();
    expect(heard).toEqual(["hidden input", "hidden change", "listed change", "wrapper input", "wrapper change", "listed change"]);
  });
  it("sends from the wrapper when the box has no hidden field (a date-and-time field), never from the text box", () => {
    vi.useFakeTimers();
    const wrapper = new EventTarget();
    const heard: string[] = [];
    wrapper.addEventListener("input", () => heard.push("input"));
    wrapper.addEventListener("change", () => heard.push("change"));
    announceDatePick(null, wrapper);
    vi.runAllTimers();
    expect(heard).toEqual(["input", "change"]);
  });
});
