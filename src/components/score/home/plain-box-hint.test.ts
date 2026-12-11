import { describe, expect, it } from "vitest";
import { deadlineNextAction, type DeadlineNextActionInput } from "@/lib/deadlines/deadline-next-action";
import type { HomeItem } from "@/server/home/home-item";
import { plainBoxHint } from "./plain-box-hint";
import { plainBoxLabel } from "./plain-box-label";

function overdueItem(flags: DeadlineNextActionInput): HomeItem {
  return { source: "overdue-deadline", nextAction: deadlineNextAction(flags) } as unknown as HomeItem;
}

describe("plain Start here box for a deadline", () => {
  it("does not tell the person to file a deadline whose financial period is not confirmed", () => {
    const item = overdueItem({ periodProvisional: true });
    expect(plainBoxHint(item)).not.toMatch(/^File it/);
    expect(plainBoxHint(item)).toContain("financial period");
    expect(plainBoxLabel(item)).toBe("Check the financial period");
  });

  it("names the step for a deadline whose filing status is unknown", () => {
    expect(plainBoxLabel(overdueItem({ filingStatusUnconfirmed: true }))).toBe("Record or waive");
  });

  it("asks to confirm the filing of a deadline the client files", () => {
    const item = overdueItem({ filingResponsibility: "CLIENT" });
    expect(plainBoxHint(item)).toBe("The client files this deadline. Once it is filed, confirm it with a note or a file.");
    expect(plainBoxLabel(item)).toBe("Confirm filed");
  });

  it("still tells the person to file a clean deadline", () => {
    expect(plainBoxHint(overdueItem({}))).toMatch(/^File it/);
  });
});
