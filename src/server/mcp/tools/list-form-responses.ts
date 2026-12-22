import { z } from "zod";
import { listSubmissions } from "@/server/forms/list-submissions";
import { RESPONSE_STATUS_FILTERS } from "@/server/forms/responses/response-filter";
import { defineMcpTool } from "../define-mcp-tool";

// Who answered, when and the review status. No answers and no uploaded files, so no attachment bytes.
export const listFormResponsesTool = defineMcpTool({
  name: "list_form_responses",
  inputShape: {
    formId: z.string().trim().min(1).max(64),
    filter: z.enum(RESPONSE_STATUS_FILTERS).optional(),
    q: z.string().trim().max(120).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: async (ctx, { limit, filter, ...args }) => {
    const page = await listSubmissions(ctx, { ...args, status: filter ?? "all", pageSize: 100 });
    return page.rows
      .slice(0, limit ?? 50)
      .map(({ id, respondentName, respondentEmail, companyName, companyHidden, givenCompanyName, submittedAt, status, flagged }) => ({ id, respondentName, respondentEmail, companyName, companyHidden, givenCompanyName, submittedAt, status, flagged }));
  },
});
