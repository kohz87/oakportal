import { Button, ButtonLink, Field, SelectInput, TextInput } from "@/components/ui";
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
}

// The filter form. A plain GET form, so the filters live in the URL and the links can be shared.
export function AuditFilterBar({ filter }: AuditFilterBarProps) {
  return (
    <form method="get" className="tools" role="search">
      <Field label="Person">
        <TextInput name="actor" defaultValue={filter.actor} maxLength={100} autoComplete="off" />
      </Field>
      <Field label="Area">
        <TextInput name="resource" defaultValue={filter.resource} maxLength={60} placeholder="companies" autoComplete="off" />
      </Field>
      <Field label="Action">
        <TextInput name="action" defaultValue={filter.action} maxLength={100} placeholder="COMPANY_UPDATED" autoComplete="off" />
      </Field>
      <Field label="Channel">
        <SelectInput name="channel" defaultValue={filter.channel} options={CHANNELS} />
      </Field>
      <Field label="From">
        <TextInput type="date" name="from" defaultValue={filter.from} />
      </Field>
      <Field label="To">
        <TextInput type="date" name="to" defaultValue={filter.to} />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary">Apply</Button>
        <ButtonLink href="/setup/audit">Clear</ButtonLink>
      </div>
    </form>
  );
}
