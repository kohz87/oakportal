import { ButtonLink, EmptyState, ListRow } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { ConversationSummary } from "@/server/assistant/list-conversations";
import { DeleteConversationButton } from "./DeleteConversationButton";

// Your saved conversations: open one to read it, or delete it.
export function ConversationList({ items }: { items: ConversationSummary[] }) {
  if (items.length === 0) return <EmptyState title="No saved conversations" description="Chats saved with the earlier assistant would show here." />;
  return (
    <div className="list">
      {items.map((item) => (
        <ListRow
          key={item.id}
          title={item.title}
          subtitle={item.messageCount + (item.messageCount === 1 ? " message" : " messages") + " · " + formatDate(item.updatedAt)}
          right={
            <span className="acts">
              <ButtonLink href={"/profile/assistant?open=" + encodeURIComponent(item.id) + "#open-conversation"} size="sm">
                Open
              </ButtonLink>
              <DeleteConversationButton id={item.id} title={item.title} />
            </span>
          }
        />
      ))}
    </div>
  );
}
