import { EmptyState } from "@/components/ui";
import { type LaterTab, LATER_TABS } from "./coming-later";

// Placeholder body for a tab whose module is built in a later phase. It shows no sample data.
export function ComingLaterTab({ tab }: { tab: LaterTab }) {
  const copy = LATER_TABS[tab];
  return (
    <section className="card">
      <EmptyState title={copy.title} description={copy.description} />
    </section>
  );
}
