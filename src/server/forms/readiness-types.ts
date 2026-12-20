// What the publish check and the builder's readiness card show. A blocker stops publishing; a warning does not.
export type ReadinessItem = { message: string; fieldId?: string };

export type Readiness = { blockers: ReadinessItem[]; warnings: ReadinessItem[] };
