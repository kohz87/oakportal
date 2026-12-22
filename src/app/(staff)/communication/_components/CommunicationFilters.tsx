"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Field, Icon, SelectInput, type SelectOption } from "@/components/ui";
import { COMMUNICATION_DIRECTIONS } from "@/server/communication/schemas";
import { directionLabel } from "@/lib/labels/direction-label";
import { channelSlug } from "../_lib/channel-slug";
import { CHANNEL_CHOICES } from "../_lib/channel-choices";
import type { CommunicationFilters as Filters } from "../_lib/parse-communication-filters";

export interface CommunicationFiltersProps {
  /** Left out when the person cannot read companies; the company filter is then hidden. */
  companies?: readonly SelectOption[];
  filters: Filters;
}

const CHANNEL_OPTIONS: SelectOption[] = [
  { value: "", label: "All channels" },
  ...CHANNEL_CHOICES.map((choice) => ({ value: channelSlug(choice.value), label: choice.label })),
];

const DIRECTION_OPTIONS: SelectOption[] = [
  { value: "", label: "All directions" },
  ...COMMUNICATION_DIRECTIONS.map((direction) => ({ value: direction, label: directionLabel(direction) })),
];

// "Filter" menu in the card header (same popover as Columns). The choices live in the URL (?company, ?channel,
// ?direction) and apply as soon as one changes, so there is no Apply button.
export function CommunicationFilters({ companies, filters }: CommunicationFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = [filters.companyId, filters.channel, filters.direction].filter(Boolean).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    // A new filter changes what is in both lists, so the page of each means nothing any more.
    next.delete("emailPage");
    next.delete("logPage");
    const query = next.toString();
    router.replace(query ? pathname + "?" + query : pathname, { scroll: false });
  };
  const change = (name: string) => (event: ChangeEvent<HTMLSelectElement>) => setParam(name, event.target.value);

  return (
    <div className="colsel co-more" ref={rootRef}>
      <button type="button" className="btn sm" aria-expanded={open} aria-controls="comm-filter-pop" onClick={() => setOpen((v) => !v)}>
        <Icon name="filter" size={15} />
        {active > 0 ? "Filter " + active : "Filter"}
      </button>
      {open ? (
        <div className="pop co-more-pop" id="comm-filter-pop" role="group" aria-label="Filter communications">
          {companies ? (
            <Field label="Company">
              <CompanyPicker name="company" options={companies} value={filters.companyId ?? ""} onChange={(id) => setParam("company", id)} emptyLabel="All companies" />
            </Field>
          ) : null}
          <Field label="Channel">
            <SelectInput name="channel" options={CHANNEL_OPTIONS} value={filters.channel ? channelSlug(filters.channel) : ""} onChange={change("channel")} />
          </Field>
          <Field label="Direction">
            <SelectInput name="direction" options={DIRECTION_OPTIONS} value={filters.direction ?? ""} onChange={change("direction")} />
          </Field>
        </div>
      ) : null}
    </div>
  );
}
