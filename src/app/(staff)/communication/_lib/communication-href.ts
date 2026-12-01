import { channelSlug } from "./channel-slug";
import type { CommunicationFilters } from "./parse-communication-filters";

// The address of the communication page with these filters. The channel is written as plain words, never the code.
export function communicationHref(filters: CommunicationFilters): string {
  const params = new URLSearchParams();
  if (filters.companyId) params.set("company", filters.companyId);
  if (filters.channel) params.set("channel", channelSlug(filters.channel));
  if (filters.direction) params.set("direction", filters.direction);
  const text = params.toString();
  return text ? "/communication?" + text : "/communication";
}
