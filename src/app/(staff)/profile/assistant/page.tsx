import type { Metadata } from "next";
import { ButtonLink, Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isScoreConnected } from "@/server/home/is-score-connected";
import { getConversation } from "@/server/assistant/get-conversation";
import { listConversations } from "@/server/assistant/list-conversations";
import { ConversationList } from "./_components/ConversationList";
import { OpenConversation } from "./_components/OpenConversation";

export const metadata: Metadata = { title: "Saved conversations · Oakportal" };

// The earlier assistant chat is switched off and Ask Score replaces it, so nothing can be added here: no form to start or continue a
// chat that nobody would answer. Conversations saved before stay readable, private to the person, and can be renamed or deleted.
export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const ctx = await requireCtx();
  const { open } = await searchParams;
  const [items, canSetUp, scoreConnected] = await Promise.all([listConversations(ctx), hasPermission(ctx, "mcp", "read"), isScoreConnected(ctx)]);
  const opened = open ? await getConversation(ctx, { id: open }).catch((err: unknown) => (err instanceof AppError ? null : Promise.reject(err))) : null;
  return (
    <>
      <PageHead back="/" breadcrumb="Profile" title="Saved conversations" subtitle="Chats you saved with the earlier assistant, private to you" />
      <Card title="What this page is" subtitle="A read-only archive">
        <p className="as-text">
          These are chats you saved with the earlier assistant. That chat is switched off and nobody answers messages saved here any more, so
          you can read, rename or delete them but not add to them.{" "}
          {scoreConnected ? (
            <>
              To ask a question now, use <b>Ask Score</b> (Ctrl J), or choose <b>Hand to Score</b> on a company, filing, envelope or intake item; Score
              works on it and reports back as a task comment.
            </>
          ) : (
            <>Score is not connected in this workspace, so there is nothing to ask a question of yet{canSetUp ? "; you can connect it in MCP and agents" : ". An admin can connect it"}.</>
          )}
        </p>
        {canSetUp ? (
          <div className="acts">
            <ButtonLink href="/setup/mcp" variant="primary">
              Open MCP and agents
            </ButtonLink>
          </div>
        ) : null}
      </Card>
      <Card title="Your saved conversations" subtitle="Only you can see these, not even Admins">
        <ConversationList items={items} />
      </Card>
      {opened ? <OpenConversation conversation={opened} /> : null}
    </>
  );
}
