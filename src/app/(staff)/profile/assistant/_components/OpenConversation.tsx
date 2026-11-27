import { Card } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { OpenConversation as Open } from "@/server/assistant/get-conversation";
import { ContinueConversationForm } from "./ContinueConversationForm";
import { RenameConversationForm } from "./RenameConversationForm";

const ROLE_LABEL = { user: "You", assistant: "Assistant", tool: "Tool" } as const;

// The open conversation: its messages, a rename box and a box to continue it.
export function OpenConversation({ conversation }: { conversation: Open }) {
  return (
    <Card title={conversation.title} subtitle={"Last updated " + formatDate(conversation.updatedAt) + " · private to you"}>
      <RenameConversationForm id={conversation.id} title={conversation.title} />
      <div className="list">
        {conversation.messages.map((message, index) => (
          <div className="li" key={index}>
            <span className="a">
              <b>{ROLE_LABEL[message.role] + (message.toolName ? " · " + message.toolName : "")}</b>
              <span className="as-text">{message.content}</span>
            </span>
          </div>
        ))}
      </div>
      <ContinueConversationForm id={conversation.id} />
    </Card>
  );
}
