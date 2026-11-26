import type { Ctx } from "@/lib/ctx/types";

export type AgentAuthResult =
  | { ok: true; ctx: Ctx; tokenId: string; tokenName: string; scopes: string[] }
  | { ok: false; status: 401 | 403; message: string };
