import { describe, expect, it } from "vitest";
import { dockSection } from "./dock-section";

describe("dockSection", () => {
  it("lights Home on the profile pages", () => {
    expect(dockSection("/profile/signature")).toBe("home");
    expect(dockSection("/profile/assistant")).toBe("home");
    expect(dockSection("/score/questions")).toBe("home");
  });

  it("lights the section of every other page, preview pages included", () => {
    expect(dockSection("/tasks/abc")).toBe("work");
    expect(dockSection("/preview")).toBe("clients");
    expect(dockSection("/preview/envelope/e1")).toBe("docs");
    expect(dockSection("/preview/form/f1")).toBe("docs");
    expect(dockSection("/preview/request/r1")).toBe("docs");
    expect(dockSection("/documents/generated/g1/edit")).toBe("docs");
  });

  it("lights nothing for an unknown path", () => {
    expect(dockSection("/nowhere")).toBeNull();
  });
});
