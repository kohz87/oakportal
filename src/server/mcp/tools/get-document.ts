import { z } from "zod";
import { getVaultDocumentSummary } from "@/server/vault/get-vault-document-summary";
import { defineMcpTool } from "../define-mcp-tool";

export const getDocumentTool = defineMcpTool({
  name: "get_document",
  inputShape: { documentId: z.string().trim().min(1).max(64) },
  run: (ctx, args) => getVaultDocumentSummary(ctx, args.documentId),
});
