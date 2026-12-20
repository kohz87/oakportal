import { describe, expect, it } from "vitest";
import { formAccessState } from "./form-access-state";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";

const now = new Date("2026-11-27T02:00:00Z");
const open = readFormSettings({});

describe("formAccessState", () => {
  it("hides drafts and deleted forms, so they answer 404", () => {
    expect(formAccessState({ status: "DRAFT", deleted: false, settings: open }, now)).toBe("hidden");
    expect(formAccessState({ status: "PUBLISHED", deleted: true, settings: open }, now)).toBe("hidden");
  });

  it("shows archived forms as closed", () => {
    expect(formAccessState({ status: "ARCHIVED", deleted: false, settings: open }, now)).toBe("closed");
  });

  it("is open when published and accepting, and closed once paused or past its closing time", () => {
    expect(formAccessState({ status: "PUBLISHED", deleted: false, settings: open }, now)).toBe("open");
    const paused = readFormSettings({ acceptingResponses: false });
    expect(formAccessState({ status: "PUBLISHED", deleted: false, settings: paused }, now)).toBe("closed");
    const past = readFormSettings({ closesAt: "2026-11-26T00:00:00Z" });
    expect(formAccessState({ status: "PUBLISHED", deleted: false, settings: past }, now)).toBe("closed");
    const future = readFormSettings({ closesAt: "2026-12-26T00:00:00Z" });
    expect(formAccessState({ status: "PUBLISHED", deleted: false, settings: future }, now)).toBe("open");
  });
});
