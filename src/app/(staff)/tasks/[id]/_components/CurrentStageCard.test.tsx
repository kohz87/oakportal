import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { CurrentStageCard } from "./CurrentStageCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
// The server actions reach the database when imported; these tests only draw the card.
vi.mock("../../actions/complete-task-stage-action", () => ({ completeTaskStageAction: vi.fn() }));
vi.mock("../../actions/create-stage-service-action", () => ({ createStageServiceAction: vi.fn() }));
vi.mock("../../actions/confirm-agent-stage-report-action", () => ({ confirmAgentStageReportAction: vi.fn() }));
vi.mock("../../actions/hand-stage-to-score-action", () => ({ handStageToScoreAction: vi.fn() }));
vi.mock("../../actions/send-stage-form-action", () => ({ sendStageFormAction: vi.fn() }));
vi.mock("../../actions/send-stage-request-action", () => ({ sendStageRequestAction: vi.fn() }));
vi.mock("../../actions/decide-stage-approval-action", () => ({ decideStageApprovalAction: vi.fn() }));

const stage = { id: "s1", name: "Collect documents", actionType: "MANUAL", status: "IN_PROGRESS", description: null, checklistItems: [] } as unknown as TaskDetailStage;

describe("CurrentStageCard", () => {
  it("offers the complete button while the task is running", () => {
    const html = renderToStaticMarkup(<CurrentStageCard stage={stage} companies={null} />);
    expect(html).toContain("Complete this stage");
    expect(html).not.toContain("This task is paused");
  });

  it("hides the complete button and says why while the task is paused", () => {
    const html = renderToStaticMarkup(<CurrentStageCard stage={stage} companies={null} paused />);
    expect(html).toContain("This task is paused. Resume it to complete this stage.");
    expect(html).not.toContain("Complete this stage");
    expect(html).not.toContain("Complete task");
  });

  it("offers a picker of the company's generated documents on a Generate Document stage, not a typed ID", () => {
    const gen = { ...stage, actionType: "DOCUMENT_GENERATION" } as unknown as TaskDetailStage;
    const html = renderToStaticMarkup(<CurrentStageCard stage={gen} companies={null} documents={[{ value: "d1", label: "Board resolution · Draft" }]} />);
    expect(html).toContain("Generated document");
    expect(html).not.toContain("Generated document ID");
    expect(html).toContain("<select");
    expect(html).toContain("Board resolution · Draft");
  });

  it("switches the checklist boxes off while the task is paused", () => {
    const withItem = { ...stage, checklistItems: [{ id: "i1", label: "Check the address", isCompleted: false }] } as unknown as TaskDetailStage;
    expect(renderToStaticMarkup(<CurrentStageCard stage={withItem} companies={null} paused />)).toMatch(/<input[^>]*disabled/);
    expect(renderToStaticMarkup(<CurrentStageCard stage={withItem} companies={null} />)).not.toMatch(/<input[^>]*disabled/);
  });
});
