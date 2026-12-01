import type { CommunicationFilters } from "./parse-communication-filters";

// The address of the communication page with these filters; the calls, meetings and notes card stays open.
export function communicationHref(filters: CommunicationFilters): string {
  const params = new URLSearchParams({ log: "1" });
  if (filters.companyId) params.set("company", filters.companyId);
  if (filters.channel) params.set("channel", filters.channel);
  if (filters.direction) params.set("direction", filters.direction);
  return "/communication?" + params.toString();
}
