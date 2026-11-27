"use client";

import {
  Button,
  ButtonLink,
  MoreMenu,
  SelectInput,
  TextInput,
} from "@/components/ui";
import type { AuditPageFilter } from "@/server/audit-log/schemas";

const CHANNELS = [
  { value: "", label: "All channels" },
  { value: "PORTAL", label: "Portal" },
  { value: "CLIENT_LINK", label: "Client link" },
  { value: "MCP", label: "MCP" },
  { value: "SCORE", label: "Score" },
  { value: "SYSTEM", label: "System" },
];

export interface AuditFilterBarProps {
  filter: AuditPageFilter;
  /** The CSV export link for the current filters. */
  exportHref: string;
}

// The card's More menu: Export CSV and the extra filters (person, area, action, channel, dates). A plain GET form, so
// the filters live in the URL and the links can be shared.
export function AuditFilterBar({ filter, exportHref }: AuditFilterBarProps) {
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
              placeholder="Action, for example COMPANY_UPDATED"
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
            <TextInput
              type="date"
              name="from"
              aria-label="From"
              defaultValue={filter.from}
            />
            <TextInput
              type="date"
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
