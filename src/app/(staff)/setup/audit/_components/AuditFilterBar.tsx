"use client";

import { Button, ButtonLink, DateInput, MoreMenu, SelectInput, TextInput } from "@/components/ui";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";
import type { AuditPageFilter } from "@/server/audit-log/schemas";

const CHANNELS = [
  { value: "", label: "All channels" },
  ...["PORTAL", "CLIENT_LINK", "MCP", "SCORE", "SYSTEM"].map((value) => ({ value, label: auditChannelLabel(value) })),
];

export interface AuditFilterBarProps {
  filter: AuditPageFilter;
  /** The CSV export link for the current filters. */
  exportHref: string;
  /** How many entries match, and how many the CSV can hold. */
  total: number;
  exportLimit: number;
}

// The card's More menu: Export CSV and the extra filters (person, area, action, channel, dates). A plain GET form, so
// the filters live in the URL and the links can be shared.
export function AuditFilterBar({ filter, exportHref, total, exportLimit }: AuditFilterBarProps) {
  return (
    <MoreMenu label="More options">
      {() => (
        <>
          <ButtonLink
            href={exportHref}
            icon="upload"
            size="sm"
            prefetch={false}
          >
            Export CSV
          </ButtonLink>
          {total > exportLimit ? (
            <p className="foot-note" role="note">
              The CSV export holds the newest {exportLimit.toLocaleString("en-SG")} of {total.toLocaleString("en-SG")} matching entries.
              Narrow the dates or filters to export the rest.
            </p>
          ) : null}
          <form method="get" className="filter-form" role="search">
            <TextInput
              name="actor"
              aria-label="Person"
              placeholder="Person"
              defaultValue={filter.actor}
              maxLength={100}
              autoComplete="off"
            />
            <TextInput
              name="resource"
              aria-label="Area"
              placeholder="Area, for example companies"
              defaultValue={filter.resource}
              maxLength={60}
              autoComplete="off"
            />
            <TextInput
              name="action"
              aria-label="Action"
              placeholder="Action, for example company updated"
              defaultValue={filter.action}
              maxLength={100}
              autoComplete="off"
            />
            <SelectInput
              name="channel"
              aria-label="Channel"
              defaultValue={filter.channel}
              options={CHANNELS}
            />
            <DateInput
              name="from"
              aria-label="From"
              defaultValue={filter.from}
            />
            <DateInput
              name="to"
              aria-label="To"
              defaultValue={filter.to}
            />
            <div className="acts">
              <Button type="submit" variant="primary" size="sm">
                Apply
              </Button>
              <ButtonLink href="/setup/audit" size="sm">
                Clear
              </ButtonLink>
            </div>
          </form>
        </>
      )}
    </MoreMenu>
  );
}
