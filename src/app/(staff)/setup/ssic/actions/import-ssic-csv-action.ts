"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readSsicCsv, SSIC_CSV_MAX_ROWS } from "@/lib/ssic/read-ssic-csv";
import { importSsicCodes } from "@/server/ssic/import-ssic-codes";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

const MAX_BYTES = 1024 * 1024;

// Loads the official list from a CSV file (code and description). Refuses a file over 1 MB, a file that is not text, a file
// with too many rows and a file with no valid code. Rows that are not a 5-digit code with a description are skipped and counted.
export async function importSsicCsvAction(_previous: unknown, formData: FormData): Promise<ActionResult<{
  added: number;
  updated: number;
  restored: number;
  unchanged: number;
  skipped: number;
}>> {
  // Sign-in and permission first: nothing of the file is read for someone who may not import.
  let ctx: Awaited<ReturnType<typeof requireCtx>>;
  try {
    ctx = await requireCtx();
    // The service checks these too; here they come before the file is read.
    await requirePermission(ctx, "catalog", "create");
    await requirePermission(ctx, "catalog", "update");
  } catch (err) {
    return mapActionError(err);
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a CSV file to import.", fieldErrors: { file: ["Choose a CSV file to import."] } };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "Keep the file under 1 MB.", fieldErrors: { file: ["Keep the file under 1 MB."] } };
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return { ok: false, error: "Save the file as CSV UTF-8 and try again.", fieldErrors: { file: ["Save the file as CSV UTF-8 and try again."] } };
  }
  const reading = readSsicCsv(text);
  if (reading.tooMany) {
    const message = "Keep the file to " + SSIC_CSV_MAX_ROWS.toLocaleString("en-US") + " rows or fewer.";
    return { ok: false, error: message, fieldErrors: { file: [message] } };
  }
  if (reading.rows.length === 0) {
    const message = "No rows with a 5-digit code were found.";
    return { ok: false, error: message, fieldErrors: { file: [message] } };
  }
  try {
    const counts = await importSsicCodes(ctx, { rows: reading.rows });
    revalidatePath("/setup/ssic");
    return { ok: true, ...counts, skipped: reading.skipped };
  } catch (err) {
    return mapActionError(err);
  }
}
