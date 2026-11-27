import type { makeStageWorkspace } from "./make-stage-workspace";

export type StageWorkspace = Awaited<ReturnType<typeof makeStageWorkspace>>;
