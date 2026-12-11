import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RoleList } from "./RoleList";

describe("RoleList counts", () => {
  it("counts the modules a role can use, in plain words", () => {
    const roles = [
      { id: "r1", name: "Admin", isSystem: true, permissionCount: 145, resourceCount: 29 },
      { id: "r2", name: "Reader", isSystem: false, permissionCount: 1, resourceCount: 1 },
    ] as never;
    // React puts comment markers between the parts of a text line; they are not shown, so they are removed here.
    const html = renderToStaticMarkup(<RoleList roles={roles} selectedId="r1" />).replace(/<!-- -->/g, "");
    expect(html).toContain("29 modules");
    expect(html).toContain("1 module");
    expect(html).not.toContain("resource");
    expect(html).not.toContain("1 modules");
  });
});
