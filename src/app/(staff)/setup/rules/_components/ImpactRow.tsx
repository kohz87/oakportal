import { ListRow, Pill } from "@/components/ui";
import type { ImpactRowView } from "../_lib/to-impact-rows";

// One open deadline a rule change would recalculate.
export function ImpactRow({ row }: { row: ImpactRowView }) {
  return (
    <ListRow
      title={row.companyName}
      subtitle={row.period + " · due " + row.due}
      right={<Pill tone={row.unconfirmed ? "blue" : "amber"}>{row.unconfirmed ? "To be confirmed" : "Pending filing"}</Pill>}
    />
  );
}
