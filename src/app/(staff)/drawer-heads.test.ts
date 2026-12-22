import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every side panel closes by the X in its header row, so every body, its "not found" one too, must draw that row.
const BODIES = [
  "tasks/_components/TaskDrawerBody.tsx",
  "services/_components/ServiceDetail.tsx",
  "services/_components/ServiceDrawerBody.tsx",
  "services/page.tsx",
  "deadlines/_components/DeadlineDetail.tsx",
  "deadlines/_components/DeadlineDrawerBody.tsx",
  "setup/audit/_components/AuditDetailDrawer.tsx",
  "setup/connectors/_components/ConnectorDrawer.tsx",
  "documents/forms/[id]/builder/_components/FieldEditDrawer.tsx",
  "companies/[id]/_components/documents/RequestDocumentsButton.tsx",
];

describe("side panel headers", () => {
  it.each(BODIES)("%s draws the header row and no Close button of its own", (path) => {
    const source = readFileSync(join(process.cwd(), "src/app/(staff)", path), "utf8");
    expect(source).toContain("<DrawerHead");
    expect(source).not.toMatch(/DrawerClose|>\s*Close\s*<\/button>/);
  });
});
