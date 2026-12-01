import { channelSlug } from "./channel-slug";
import { COMMUNICATION_CHANNELS, COMMUNICATION_DIRECTIONS } from "@/server/communication/schemas";

export interface CommunicationFilters {
  companyId?: string;
  channel?: (typeof COMMUNICATION_CHANNELS)[number];
  direction?: (typeof COMMUNICATION_DIRECTIONS)[number];
}

type RawParams = Record<string, string | string[] | undefined>;

// Reads ?company, ?channel (written as plain words such as "email"; the old code form still works) and ?direction. Unknown or malformed values are dropped, so a bad URL shows the unfiltered list.
export function parseCommunicationFilters(raw: RawParams): CommunicationFilters {
  const companyValue = (Array.isArray(raw.company) ? raw.company[0] : raw.company)?.trim() ?? "";
  const channelValue = Array.isArray(raw.channel) ? raw.channel[0] : raw.channel;
  const directionValue = Array.isArray(raw.direction) ? raw.direction[0] : raw.direction;
  const filters: CommunicationFilters = {};
  if (companyValue.length > 0 && companyValue.length <= 64) filters.companyId = companyValue;
  const channel = COMMUNICATION_CHANNELS.find((value) => channelSlug(value) === channelValue || value === channelValue);
  if (channel) filters.channel = channel;
  const direction = COMMUNICATION_DIRECTIONS.find((value) => value === directionValue);
  if (direction) filters.direction = direction;
  return filters;
}
