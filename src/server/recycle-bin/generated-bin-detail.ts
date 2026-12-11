import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format";

export interface GeneratedBinRow {
  status: string;
  createdAt: Date;
  templateVersion: number | null;
  company: { name: string } | null;
  template: { name: string } | null;
}

// The words that tell one generated document from another in the bin: company, template and version, status, created date.
export function generatedBinDetail(row: GeneratedBinRow): string {
  const company = row.company?.name ?? "No company";
  const template = row.template ? row.template.name + (row.templateVersion === null ? "" : " v" + row.templateVersion) : "No template";
  return [company, template, humanizeEnum(row.status), "Created " + formatDate(row.createdAt)].join(" · ");
}
