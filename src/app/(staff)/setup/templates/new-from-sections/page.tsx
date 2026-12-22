import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listComposeSources } from "@/server/templates/compose/list-compose-sources";
import { ComposeForm } from "./_components/ComposeForm";

export const metadata: Metadata = { title: "New from sections · Oakportal" };

// A new template made from sections of other ones. Someone who may not create templates is refused by the service.
export default async function Page() {
  const ctx = await requireCtx();
  const sources = await listComposeSources(ctx);
  const canShare = (await hasPermission(ctx, "partials", "create")) && (await hasPermission(ctx, "templates", "update"));
  return (
    <>
      <PageHead
        back="/setup/templates"
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title="New from sections"
        subtitle="Pick sections from any template, put them in order, and make a new one."
      />
      {sources.length === 0 ? (
        <Card title="Templates">
          <EmptyState title="No templates yet" description="Make a template first, then pick from it here." />
        </Card>
      ) : (
        <ComposeForm sources={sources} canShare={canShare} />
      )}
    </>
  );
}
