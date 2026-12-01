import { channelLabel } from "@/lib/labels/channel-label";
import { COMMUNICATION_CHANNELS, MANUAL_CHANNELS } from "@/server/communication/schemas";

type Channel = (typeof COMMUNICATION_CHANNELS)[number];

// What a person logs most comes first, so the Log form starts on Call.
const ORDER: readonly Channel[] = ["CALL", "MEETING", "NOTE", "EMAIL_CHANNEL", "SMS_CHANNEL", "PORTAL_MESSAGE_CHANNEL"];

// The one list of channels, in the order the Filter menu and the Log form both show them.
export const CHANNEL_CHOICES: readonly { value: Channel; label: string }[] = ORDER.filter((channel) => COMMUNICATION_CHANNELS.includes(channel)).map((channel) => ({
  value: channel,
  label: channelLabel(channel),
}));

// The channels the Log and Edit forms offer: only what people log by hand. Email is matched from the mailbox or sent by the app.
export const LOGGABLE_CHANNEL_CHOICES = CHANNEL_CHOICES.filter((choice) => (MANUAL_CHANNELS as readonly string[]).includes(choice.value));
