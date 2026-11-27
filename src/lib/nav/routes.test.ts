import { describe, expect, it } from "vitest";
import { PAGES, SECTIONS, pagesInSection, sectionOfPath, setupGroups } from "./routes";

describe("navigation map", () => {
  it("gives every hidden page a parent that exists", () => {
    const ids = new Set(PAGES.map((p) => p.id));
    for (const page of PAGES.filter((p) => p.hidden)) {
      expect(page.parent, page.id).toBeDefined();
      expect(ids.has(page.parent ?? ""), page.id).toBe(true);
    }
  });

  it("gives every section at least one visible page", () => {
    for (const section of SECTIONS) {
      expect(pagesInSection(section.id).length, section.id).toBeGreaterThan(0);
    }
  });

  it("has unique page ids and absolute paths", () => {
    const ids = PAGES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const page of PAGES) expect(page.path.startsWith("/"), page.id).toBe(true);
  });

  it("maps paths, including dynamic and nested ones, to their section", () => {
    expect(sectionOfPath("/")).toBe("home");
    expect(sectionOfPath("/companies/abc")).toBe("clients");
    expect(sectionOfPath("/companies/abc/audit")).toBe("clients");
    expect(sectionOfPath("/documents/esigning/new")).toBe("docs");
    expect(sectionOfPath("/documents/forms/f1/responses/r1")).toBe("docs");
    expect(sectionOfPath("/setup/roles?tab=2")).toBe("setup");
    expect(sectionOfPath("/profile/signature")).toBe("profile");
    expect(sectionOfPath("/preview")).toBe("profile");
    expect(sectionOfPath("/nowhere")).toBeNull();
  });

  it("starts each section on a page that belongs to it", () => {
    for (const section of SECTIONS) {
      expect(sectionOfPath(section.firstPath), section.id).toBe(section.id);
    }
  });

  it("lists the Setup groups in sidebar order", () => {
    expect(setupGroups().map((g) => g.group)).toEqual(["People", "Services", "Templates", "System"]);
  });
});
