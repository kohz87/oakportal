import type { ActiveFilterItem, SelectOption } from "@/components/ui";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import { optionLabel } from "../../_shared/option-label";
import { communicationHref } from "./communication-href";
import type { CommunicationFilters } from "./parse-communication-filters";

// One chip per filter that is on for the calls, meetings and notes card, each linking to the page without it.
export function communicationFilterItems(filters: CommunicationFilters, companies: readonly SelectOption[] | null): ActiveFilterItem[] {
  const items: ActiveFilterItem[] = [];
  if (filters.companyId) items.push({ key: "company", label: optionLabel(companies ? [...companies] : null, filters.companyId), href: communicationHref({ ...filters, companyId: undefined }) });
  if (filters.channel) items.push({ key: "channel", label: "Channel: " + channelLabel(filters.channel), href: communicationHref({ ...filters, channel: undefined }) });
  if (filters.direction) items.push({ key: "direction", label: "Direction: " + directionLabel(filters.direction), href: communicationHref({ ...filters, direction: undefined }) });
  return items;
}
