import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { describeProposal } from "./describe-proposal";
import { KEYS_SAID_ANOTHER_WAY } from "./keys-said-another-way";

// The tools whose service makes the proposal, with the name it gives.
const BY_SERVICE: Record<string, string> = { "create-task-proposal.ts": "createTask", "log-communication-proposal.ts": "logCommunication", "task-status-proposal.ts": "taskStatusChange" };

describe("every proposal tool an agent has", () => {
  const dir = join(process.cwd(), "src/server/mcp/tools");
  const tools = readdirSync(dir).filter((name) => name.endsWith("-proposal.ts"));

  it("is known to the plain-words view, so a new tool is looked at before it reaches the inbox", () => {
    expect(tools.length).toBeGreaterThan(20);
    for (const tool of tools) {
      const op = BY_SERVICE[tool] ?? /\bop: "(\w+)"/.exec(readFileSync(join(dir, tool), "utf8"))?.[1];
      expect(op, tool).toBeDefined();
      expect(Object.hasOwn(KEYS_SAID_ANOTHER_WAY, op!), tool + ": add " + op + " to keys-said-another-way.ts").toBe(true);
      const { lines } = describeProposal({ title: "Stored title", resource: "tasks", companyId: null, contactId: null, changes: { op } }, [{ incomingValue: "x" }]);
      expect(lines, tool + " shows its op as a row").toEqual([]);
    }
  });
});
