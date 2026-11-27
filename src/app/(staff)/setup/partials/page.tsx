import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { listPartials } from "@/server/templates/list-partials";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { NewPartialButton } from "./_components/NewPartialButton";
import { PartialsTable } from "./_components/PartialsTable";
import { partialRows } from "./_lib/partial-rows";

export const metadata: Metadata = { title: "Partials · Oakportal" };

// Reusable wording placed inside templates, with the Columns chooser and an Edit button on each row.
export default async function Page() {
  const ctx = await requireCtx();
  const [partials, usage] = await Promise.all([listPartials(ctx), partialUsageCounts(ctx)]);
  const rows = partialRows(partials, usage);
  return (
    <>
      <PageHead title="Partials" subtitle="Reusable wording placed inside templates" actions={<NewPartialButton />} />
      <section className="card">
        <PartialsTable rows={rows} />
        <span className="foot-note">
          Templates pick up changes to a partial the next time they are generated. <Link href="/setup/templates">Back to templates</Link>
        </span>
      </section>
    </>
  );
}
