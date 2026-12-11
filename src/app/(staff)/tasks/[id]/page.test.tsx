import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({
  status: "IN_PROGRESS",
  dueDate: new Date("2020-01-01T00:00:00Z") as Date | null,
  stages: 1,
}));

vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/tasks/get-task", () => ({
  getTask: async () => ({
    task: {
      id: "t1",
      title: "Annual return, FY 2026",
      status: state.status,
      dueDate: state.dueDate,
      description: null,
      priority: "MEDIUM",
      pipeline: { name: "Annual compliance" },
      company: null,
      owner: null,
      failureReason: null,
      deadlineOccurrenceId: null,
      createdAt: new Date("2026-11-01T00:00:00Z"),
      updatedAt: new Date("2026-11-01T00:00:00Z"),
    },
    stages: Array.from({ length: state.stages }, (_, index) => {
      const n = index + 1;
      return {
        id: "s" + n,
        name: "Prepare figures",
        position: n,
        status: "IN_PROGRESS",
        actionType: "MANUAL",
        isRequired: true,
      };
    }),
  }),
}));
vi.mock("../../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => null }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [] }));
vi.mock("@/server/score/can-hand-to-score", () => ({ canHandToScore: async () => false }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("@/server/generation/list-generated-documents", () => ({ listGeneratedDocuments: vi.fn() }));
vi.mock("@/server/tasks/stages/approval-decision-mode", () => ({ approvalDecisionMode: vi.fn() }));
vi.mock("./_lib/load-envelope-stage-choices", () => ({ loadEnvelopeStageChoices: vi.fn() }));
vi.mock("./_lib/find-current-stage", () => ({ findCurrentStage: () => null }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/CurrentStageCard", () => ({ CurrentStageCard: () => null }));
vi.mock("./_components/EditTaskForm", () => ({ EditTaskForm: () => null }));
vi.mock("./_components/StageList", () => ({ StageList: () => null }));
vi.mock("./_components/TaskFailureNote", () => ({ TaskFailureNote: () => null }));
vi.mock("./_components/TaskStatusActions", () => ({ TaskStatusActions: () => null }));
vi.mock("../../_shared/title-metadata", () => ({ titleMetadata: () => async () => ({}) }));

describe("task page", () => {
  beforeEach(() => {
    state.status = "IN_PROGRESS";
    state.dueDate = new Date("2020-01-01T00:00:00Z");
    state.stages = 1;
  });

  const render = async (): Promise<string> => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "t1" }) }));

  it("shows a late open task with an Overdue pill", async () => {
    expect(await render()).toContain(">Overdue<");
  });

  it("does not show Overdue for a completed task with the same due date", async () => {
    state.status = "COMPLETED";
    expect(await render()).not.toContain(">Overdue<");
  });

  it("says one stage in the singular", async () => {
    state.stages = 1;
    const html = await render();
    expect(html).toContain(">1 stage<");
    expect(html).not.toContain("1 stages");
  });

  it("says the stage count in the plural", async () => {
    state.stages = 3;
    expect(await render()).toContain("3 stages");
  });
});
