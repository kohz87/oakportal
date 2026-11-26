import { createHash } from "node:crypto";
import { encryptText } from "@/lib/crypto/encrypt-text";
import type { FieldRule } from "../engine/types";
import { requestToken } from "./request-token";

export function requestTokenRules(): FieldRule[] {
  return [
    { to: "publicTokenHash", transform: (_v, row, ctx) => createHash("sha256").update(requestToken(ctx.workspaceId, String(row.id))).digest("hex") },
    { to: "publicTokenEncrypted", transform: (_v, row, ctx) => encryptText(requestToken(ctx.workspaceId, String(row.id))) },
    { to: "tokenCreatedAt", transform: () => new Date() },
    { to: "remindersEnabled", transform: () => false },
  ];
}
