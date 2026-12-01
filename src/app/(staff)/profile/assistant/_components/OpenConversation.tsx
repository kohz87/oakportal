import { ButtonLink, Card } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { OpenConversation as Open } from "@/server/assistant/get-conversation";
import { ConversationMessage } from "./ConversationMessage";
import { RenameConversationForm } from "./RenameConversationForm";

const ROLE_LABEL = { user: "You", assistant: "Assistant", tool: "Tool" } as const;

// The open conversation: its messages (read only) and a rename box. It has a way to close it again.
export function OpenConversation({ conversation }: { conversation: Open }) {
  return (
    <Card
      id="open-conversation"
      title={conversation.title}
      subtitle={"Last updated " + formatDate(conversation.updatedAt) + " · private to you"}
      actions={
        <ButtonLink href="/profile/assistant" size="sm">
          Close
        </ButtonLink>
      }
    >
      <RenameConversationForm id={conversation.id} title={conversation.title} />
      <div className="list">
        {conversation.messages.map((message, index) => (
          <div className="li" key={index}>
            <span className="a">
              <b>{ROLE_LABEL[message.role] + (message.toolName ? " · " + message.toolName : "")}</b>
              <ConversationMessage text={message.content} />
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
