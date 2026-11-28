// What a write service returns when it can either apply the change or only propose it (agents never change client data directly).
// New services use this shape; existing services keep their own return shapes for now.
export type ProposedResult = { kind: "proposed"; proposalId: string };
export type WriteResult<T> = { kind: "done"; value: T } | ProposedResult;
