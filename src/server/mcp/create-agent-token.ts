import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { buildAgentToken } from "@/lib/mcp/token/build-agent-token";
import { expiryFromDays } from "@/lib/mcp/token/expiry-from-days";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMcpPerson } from "./assert-mcp-person";
import { enabledToolNames } from "./enabled-tool-names";
import { insertAgentToken } from "./insert-agent-token";
import { createAgentTokenSchema } from "./schemas";

// Makes an agent token. The clear token is returned here once; only its hash and prefix are stored.
// Scopes are the tools the token may call, and only switched-on tools can be chosen.
export async function createAgentToken(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createAgentTokenSchema, input);
  const userId = assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "create");
  const enabled = new Set(await enabledToolNames(ctx));
  const off = data.scopes.filter((scope) => !enabled.has(scope));
  if (off.length > 0) {
    throw new ValidationError("Some tools are switched off or unknown.", { scopes: off.map((name) => name + " is not available") });
  }
  const built = buildAgentToken();
  const now = new Date();
  const row = await insertAgentToken(ctx, {
    name: data.name,
    scopes: [...new Set(data.scopes)],
    expiresAt: expiryFromDays(data.expiresInDays, now),
    createdById: userId,
    built,
    auditSummary: "Created agent token " + data.name,
  });
  return { ...row, token: built.token };
}
