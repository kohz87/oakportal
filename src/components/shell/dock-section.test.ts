import { describe, expect, it } from "vitest";
import { dockSection } from "./dock-section";

describe("dockSection", () => {
  it("lights nothing on the profile pages, which belong to the avatar menu", () => {
    expect(dockSection("/profile/signature")).toBeNull();
    expect(dockSection("/profile/assistant")).toBeNull();
    expect(dockSection("/score/questions")).toBeNull();
  });
  it("still lights Home on Home", () => {
    expect(dockSection("/")).toBe("home");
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
