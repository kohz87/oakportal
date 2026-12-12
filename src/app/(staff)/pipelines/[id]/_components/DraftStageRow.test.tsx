import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { DraftStageRow } from "./DraftStageRow";
import type { DraftRow } from "../_lib/to-draft-rows";

vi.mock("./StageForm", () => ({ StageForm: () => null }));
vi.mock("../../actions/move-stage-action", () => ({ moveStageAction: vi.fn() }));
vi.mock("../../actions/remove-stage-action", () => ({ removeStageAction: vi.fn() }));

describe("DraftStageRow", () => {
  it("shows Edit at the same small size as Up, Down and Remove", () => {
    const row: DraftRow = {
      id: "s1", position: 1, name: "Review", description: "", actionType: "MANUAL", typeLabel: "Task", typeTone: "blue", isRequired: true,
      limitDays: null, branchTargetId: "", branchText: null, checklistText: "", keptSettings: "", branchOptions: [],
    };
    const html = renderToStaticMarkup(<DraftStageRow row={row} versionId="v1" orderedIds={["s1"]} index={0} />);
    const small = buttonClasses({ size: "sm" });
    expect(html).toMatch(new RegExp(`<button[^>]*class="${small}"[^>]*>Edit<`));
  });
});
