import type { Metadata } from "next";
import { ButtonLink, Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { getConversation } from "@/server/assistant/get-conversation";
import { listConversations } from "@/server/assistant/list-conversations";
import { ConversationList } from "./_components/ConversationList";
import { NewConversationForm } from "./_components/NewConversationForm";
import { OpenConversation } from "./_components/OpenConversation";

export const metadata: Metadata = { title: "Saved conversations · Oakportal" };

// The old assistant chat is switched off; Ask Score replaces it. Your saved conversations stay available, private to you.
export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const ctx = await requireCtx();
  const { open } = await searchParams;
  const items = await listConversations(ctx);
  const opened = open ? await getConversation(ctx, { id: open }).catch((err: unknown) => (err instanceof AppError ? null : Promise.reject(err))) : null;
  return (
    <>
      <PageHead breadcrumb="Profile" title="Saved conversations" subtitle="Chats you saved earlier, private to you" />
      <Card title="The assistant chat is switched off" subtitle="Ask Score replaces it">
        <p className="as-text">
          Nobody answers messages saved here any more. Use Ask Score (Ctrl J) to ask a question, or <b>Hand to Score</b> on a company,
          filing, envelope or intake item; Score works on it and reports back as a task comment.
        </p>
        <div className="acts">
          <ButtonLink href="/setup/mcp" variant="primary">
            Open MCP and agents
          </ButtonLink>
        </div>
      </Card>
      <Card title="Saved conversations" subtitle="Only you can see these, not even Admins">
        <ConversationList items={items} />
      </Card>
      {opened ? <OpenConversation conversation={opened} /> : null}
      <Card title="Save a conversation" subtitle="Numbers shaped like an ID number are masked before they are saved">
        <NewConversationForm />
      </Card>
    </>
  );
}
