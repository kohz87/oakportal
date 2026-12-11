import { describe, expect, it } from "vitest";
import type { DeletedListItem } from "@/server/recycle-bin/list-deleted-items";
import { toBinRowView } from "./to-bin-row-view";

const base: DeletedListItem = {
  kind: "generated",
  id: "g1",
  label: "Untitled",
  deletedAt: new Date("2026-12-10T10:00:00+08:00"),
  deletedById: null,
  deletedByName: null,
  reason: null,
};

describe("toBinRowView", () => {
  it("shows the detail line and the reason after it", () => {
    const view = toBinRowView({ ...base, detail: "Kopi Lane Holdings · Draft", reason: "Duplicate" });
    expect(view.detail).toBe("Kopi Lane Holdings · Draft · Reason: Duplicate");
  });

  it("shows only the reason when a record has no detail line", () => {
    const view = toBinRowView({ ...base, kind: "company", reason: "Duplicate" });
    expect(view.detail).toBe("Reason: Duplicate");
  });

  it("has no detail line when there is neither a detail nor a reason", () => {
    expect(toBinRowView(base).detail).toBeNull();
  });

  it("masks an ID number typed into the reason, because reasons are free text", () => {
    const view = toBinRowView({ ...base, reason: "Entered S1234567D by mistake" });
    expect(view.detail).not.toContain("S1234567D");
  });
});
