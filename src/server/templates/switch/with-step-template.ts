import { isRecord } from "@/lib/db/is-record";

// A document step's stored settings with another template. Everything else in them stays exactly as it was.
export function withStepTemplate(config: unknown, templateId: string): Record<string, unknown> {
  return { ...(isRecord(config) ? config : {}), templateIds: [templateId] };
}
