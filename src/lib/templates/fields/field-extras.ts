import { isRecord } from "@/lib/db/is-record";
import type { FieldSpec } from "./field-spec";

// What an entry of a question list says beside its name and type: the line under its box, the answer it starts with, that it may stay blank, and that it was made in the text (own-fields/).
export function fieldExtras(entry: unknown): Pick<FieldSpec, "help" | "usual" | "optional" | "own"> {
  if (!isRecord(entry)) return {};
  const { help, usual, optional, own } = entry;
  return { ...(typeof help === "string" && help.trim() ? { help: help.trim() } : {}), ...(typeof usual === "string" && usual.trim() ? { usual: usual.trim() } : {}), ...(optional === true ? { optional: true as const } : {}), ...(own === true ? { own: true as const } : {}) };
}
