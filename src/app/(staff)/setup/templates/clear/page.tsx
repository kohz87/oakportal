import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { mayClear } from "@/server/templates/clear/may-clear";
import { readClearFacts } from "@/server/templates/clear/read-clear-facts";
import { ClearTemplates } from "./_components/ClearTemplates";

export const metadata: Metadata = { title: "Remove all but… · Oakportal" };

// Setup › Templates › ⋯ › Remove all but…: tick what stays, see what goes, and move the rest to the recycle bin in one go. For owners only.
export default async function Page() {
  const ctx = await requireCtx();
  if (!(await mayClear(ctx))) notFound();
  return (
    <>
      <PageHead
        back="/setup/templates"
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title="Remove all but…"
        subtitle="Tick what stays. The rest goes to the recycle bin, where you can restore it for 30 days."
      />
      <ClearTemplates facts={await readClearFacts(ctx)} />
    </>
  );
}
