import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every popover closes the same way (outside press, Escape, focus leaving): through useDismiss, not its own listeners.
describe("popovers close through useDismiss", () => {
  it.each(["ColumnsChooser", "MoreMenu", "ValueMenu", "FilterPopover"])("%s", (name) => {
    expect(readFileSync(join(process.cwd(), "src/components/ui/" + name + ".tsx"), "utf8")).toContain("useDismiss(");
  });
});
