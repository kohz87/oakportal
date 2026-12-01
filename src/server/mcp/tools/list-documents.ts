import { z } from "zod";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { defineMcpTool } from "../define-mcp-tool";

export const listDocumentsTool = defineMcpTool({
  name: "list_documents",
  inputShape: {
    status: z.enum(["all", "queued", "processing", "review", "failed", "duplicates"]).optional(),
    companyId: z.string().trim().min(1).max(64).optional(),
    q: z.string().trim().max(200).optional(),
    limit: z.number().int().min(1).max(200).optional(),
  },
  run: (ctx, args) => listVaultDocuments(ctx, { ...args, withCounts: true }),
});
