import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { ConversationMessage } from "./schemas";

// The title and messages as they are stored: every NRIC/FIN-shaped number (tool outputs included) shown masked.
export function maskConversation(title: string, messages: ConversationMessage[]) {
  return { title: maskIdText(title), messages: maskIdJson(messages) };
}
