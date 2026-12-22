import "./load-test-env";
import { expect, it } from "vitest";
import { db } from "@/lib/db/client";

// The response list and its search look up each response's intake item by its source; without this index each lookup reads every
// intake item of the workspace.
it("Proposal has an index on its source", async () => {
  const rows = await db.$queryRaw<{ indexdef: string }[]>`SELECT indexdef FROM pg_indexes WHERE schemaname = current_schema() AND tablename = 'Proposal'`;
  expect(rows.some((row) => row.indexdef.includes('("workspaceId", "sourceKind", "sourceRef")'))).toBe(true);
});
