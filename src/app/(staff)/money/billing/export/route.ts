import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { httpStatusOf } from "@/lib/http-status-of";
import { exportBillingCsv } from "@/server/billing/export/export-billing-csv";
import { readBillingFilter } from "../_lib/read-billing-filter";

// The current billing view as a CSV download. Errors come back as JSON with a message, never a stack.
export async function GET(request: Request) {
  try {
    const ctx = await requireCtx();
    const url = new URL(request.url);
    const params: Record<string, string> = {};
    url.searchParams.forEach((value, key) => {
      params[key] = value;
    });
    const file = await exportBillingCsv(ctx, readBillingFilter(params));
    return new Response("﻿" + file.body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + file.filename + '"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof AppError ? err.message : "Something went wrong. Try again.";
    return Response.json({ error: message }, { status: httpStatusOf(err) });
  }
}
