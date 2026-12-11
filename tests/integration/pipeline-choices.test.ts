import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { CompanyNewTask } from "@/app/(staff)/companies/[id]/_components/CompanyNewTask";
import { NewTaskButton } from "@/app/(staff)/tasks/_components/NewTaskButton";
import TasksPage from "@/app/(staff)/tasks/page";
import { loadPipelineChoices } from "@/app/(staff)/tasks/_lib/load-pipeline-choices";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
// The Tasks page reads the company picked in the top bar from a cookie; none is set.
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"], ["pipelines", "CREATE"], ["pipelines", "UPDATE"], ["companies", "READ"], ["tasks", "CREATE"], ["tasks", "READ"],
];

describe("Create task pipeline choices", () => {
  let workspaceId = "";
  let arjunCtx: ReturnType<typeof personCtx>;
  let taskOnlyCtx: ReturnType<typeof personCtx>;
  let earlierVersionId = "";

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    const ws = await makeWorkspace("pipe-choices");
    workspaceId = ws.id;
    const role = await makeRole(ws.id, GRANTS);
    const arjun = await makeUser({ name: "Arjun Nair" });
    await makeMembership(arjun.id, ws.id, role.id);
    arjunCtx = personCtx(arjun.id, ws.id, role.id);
    const taskRole = await makeRole(ws.id, [["tasks", "READ"]]);
    const other = await makeUser({ name: "Priya Shah" });
    await makeMembership(other.id, ws.id, taskRole.id);
    taskOnlyCtx = personCtx(other.id, ws.id, taskRole.id);

    // Two pipelines with the same name, published with the same stages; their created dates tell them apart.
    const earlier = await makePublished("Client Onboarding", "2026-03-03T04:00:00Z");
    await makePublished("Client Onboarding", "2026-05-06T04:00:00Z");
    earlierVersionId = earlier;
  });

  afterAll(async () => {
    await deleteTestWorkspace(db, workspaceId);
  });

  // Creates a pipeline with two stages, publishes it, and sets its created date. Returns the live version id.
  async function makePublished(name: string, createdAt: string): Promise<string> {
    const pipeline = (await createPipeline(arjunCtx, { name })) as { id: string; draftVersionId: string };
    await addPipelineStage(arjunCtx, { versionId: pipeline.draftVersionId, stage: { name: "Company profile", actionType: "COMPANY_PROFILE" } });
    await addPipelineStage(arjunCtx, { versionId: pipeline.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
    const published = (await publishPipelineVersion(arjunCtx, { versionId: pipeline.draftVersionId })) as { id: string };
    await db.taskPipeline.update({ where: { id: pipeline.id }, data: { createdAt: new Date(createdAt) } });
    return published.id;
  }

  it("gives both entry points the same choices, dated and in stage order, with the earlier copy preselected", async () => {
    mocks.requireCtx.mockResolvedValue(arjunCtx);
    const loaded = await loadPipelineChoices(arjunCtx);
    expect(loaded.choices).toHaveLength(2);
    expect(loaded.choices.map((choice) => choice.label)).toEqual(
      expect.arrayContaining(["Client Onboarding · version 1 · created 3 Mar 2026", "Client Onboarding · version 1 · created 6 May 2026"]),
    );
    for (const choice of loaded.choices) expect(choice.stages).toEqual([{ name: "Company profile", actionType: "COMPANY_PROFILE" }, { name: "Review", actionType: "MANUAL" }]);
    expect(loaded.defaultId).toBe(earlierVersionId);

    const element = await CompanyNewTask({ companyId: "c1", companyName: "Kopi Lane Holdings" });
    expect(element.props.pipelines).toEqual(loaded.choices);
    expect(element.props.defaultPipelineId).toBe(loaded.defaultId);
  });

  // The elements of a page tree, following every prop (the Create task button sits in the header's actions).
  function elementsOf(node: unknown): { type: unknown; props: Record<string, unknown> }[] {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (typeof node !== "object" || node === null || !("props" in node) || !("type" in node)) return [];
    const props = (node as { props: Record<string, unknown> }).props;
    return [{ type: (node as { type: unknown }).type, props }, ...Object.values(props).flatMap(elementsOf)];
  }

  it("hands the same choices to the Create task button on the Tasks page", async () => {
    mocks.requireCtx.mockResolvedValue(arjunCtx);
    const loaded = await loadPipelineChoices(arjunCtx);
    const tree = await TasksPage({ searchParams: Promise.resolve({}) });
    const button = elementsOf(tree).find((element) => element.type === NewTaskButton);
    expect(button?.props.pipelines).toEqual(loaded.choices);
    expect(button?.props.defaultPipelineId).toBe(earlierVersionId);
  });

  it("gives no choices without permission to read pipelines", async () => {
    expect(await loadPipelineChoices(taskOnlyCtx)).toEqual({ choices: [], defaultId: "" });
  });
});
