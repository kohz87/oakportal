import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { readScheduleFrequency } from "./read-schedule-frequency";

describe("readScheduleFrequency", () => {
  it("reads Off, Every day and Every week", () => {
    expect(readScheduleFrequency("OFF")).toEqual({ enabled: false, frequency: "DAILY" });
    expect(readScheduleFrequency("DAILY")).toEqual({ enabled: true, frequency: "DAILY" });
    expect(readScheduleFrequency("WEEKLY")).toEqual({ enabled: true, frequency: "WEEKLY" });
  });

  it("refuses a missing or unknown frequency with a field error, never switching the schedule on", () => {
    for (const value of [null, "", "HOURLY", "daily"]) {
      try {
        readScheduleFrequency(value);
        expect.unreachable("should have refused");
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        expect((err as ValidationError).fieldErrors.frequency).toHaveLength(1);
      }
    }
  });
});
