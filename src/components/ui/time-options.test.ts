import { describe, expect, it } from "vitest";
import { timeOptions } from "./time-options";

describe("timeOptions", () => {
  it("lists every quarter hour of the day", () => {
    const options = timeOptions();
    expect(options).toHaveLength(96);
    expect(options[0]).toBe("12:00 am");
    expect(options[options.length - 1]).toBe("11:45 pm");
  });
});
