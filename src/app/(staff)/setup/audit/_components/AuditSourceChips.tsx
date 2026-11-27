import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { AuditPageFilter } from "@/server/audit-log/schemas";
import { auditHref } from "../_lib/audit-href";
import { activeSourceChip, AUDIT_SOURCE_CHIPS } from "../_lib/audit-source-chips";

// The toolbar's source chips (All, MCP, E-signing, Forms, Manual). Each is a link that keeps the other filters.
export function AuditSourceChips({ filter }: { filter: AuditPageFilter }) {
  const active = activeSourceChip(filter);
  return (
    <div className="chips" role="group" aria-label="Source">
      {AUDIT_SOURCE_CHIPS.map((chip) => (
        <Link
          key={chip.key}
          prefetch={false}
          className={cx("chip", active === chip.key && "on")}
          aria-current={active === chip.key ? "true" : undefined}
          href={auditHref("/setup/audit", filter, { channel: chip.channel, resource: chip.resource, page: null, entry: null })}
        >
          {chip.label}
        </Link>
      ))}
    </div>
  );
}
