import type { Metadata } from "next";
import { ButtonLink, Card, DeferredControl, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Business Assistant · Oakportal" };

// The Business Assistant from Oakcloud is switched off here. Score takes its place after launch.
export default function Page() {
  return (
    <>
      <PageHead breadcrumb="Profile" title="Business Assistant" subtitle="Oakcloud's Olaf chat" />
      <Card title="Switched off in Oakportal" subtitle="Score becomes the assistant after launch">
        <p className="as-text">
          The Business Assistant is not enabled for this workspace. Saved conversations come back with Score. After launch, use{" "}
          <b>Hand to Score</b> on a client, filing, envelope or intake item; the Score team works on it and reports back as a
          task comment.
        </p>
        <div className="acts">
          <ButtonLink href="/setup/mcp" variant="primary">
            Open MCP and agents
          </ButtonLink>
          <DeferredControl label="Saved conversations" />
        </div>
      </Card>
    </>
  );
}
