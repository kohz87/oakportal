import { Button, Field, SelectInput, type SelectOption } from "@/components/ui";
import { COMMUNICATION_CHANNELS, COMMUNICATION_DIRECTIONS } from "@/server/communication/schemas";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import type { CommunicationFilters as Filters } from "../_lib/parse-communication-filters";

export interface CommunicationFiltersProps {
  /** Left out when the person cannot read companies; the company filter is then hidden. */
  companies?: readonly SelectOption[];
  filters: Filters;
}

const CHANNEL_OPTIONS: SelectOption[] = [
  { value: "", label: "All channels" },
  ...COMMUNICATION_CHANNELS.map((channel) => ({ value: channel, label: channelLabel(channel) })),
];

const DIRECTION_OPTIONS: SelectOption[] = [
  { value: "", label: "All directions" },
  ...COMMUNICATION_DIRECTIONS.map((direction) => ({ value: direction, label: directionLabel(direction) })),
];

// Plain GET form: the choices live in the URL, so the list works without client JavaScript.
export function CommunicationFilters({ companies, filters }: CommunicationFiltersProps) {
  const companyOptions: SelectOption[] | null = companies ? [{ value: "", label: "All companies" }, ...companies] : null;
  return (
    <form method="get" className="tools" aria-label="Filter communications">
      {companyOptions ? (
        <Field label="Company">
          <SelectInput name="company" options={companyOptions} defaultValue={filters.companyId ?? ""} />
        </Field>
      ) : null}
      <Field label="Channel">
        <SelectInput name="channel" options={CHANNEL_OPTIONS} defaultValue={filters.channel ?? ""} />
      </Field>
      <Field label="Direction">
        <SelectInput name="direction" options={DIRECTION_OPTIONS} defaultValue={filters.direction ?? ""} />
      </Field>
      <Button type="submit" variant="primary">Apply</Button>
    </form>
  );
}
