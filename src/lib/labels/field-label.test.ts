import { describe, expect, it } from "vitest";
import { fieldLabel } from "./field-label";

describe("fieldLabel", () => {
  it("turns placeholder keys into plain labels", () => {
    expect(fieldLabel("custom.agm_time")).toBe("AGM time");
    expect(fieldLabel("custom.agm_date")).toBe("AGM date");
    expect(fieldLabel("meeting.venue")).toBe("Meeting venue");
    expect(fieldLabel("meetingVenue")).toBe("Meeting venue");
    expect(fieldLabel("new_director.idNumber")).toBe("New director ID number");
    expect(fieldLabel("Directors")).toBe("Directors");
  });
});
