import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, PageHead } from "@/components/ui";
import { PAGES, SECTIONS } from "@/lib/nav/routes";
import { fillPath } from "./placeholder-href";
import { placeholderPhase } from "./placeholder-phase";

export interface PlaceholderPageProps {
  /** The id of the page in PAGES (src/lib/nav/pages.ts). */
  pageId: string;
  /** Values for dynamic segments, e.g. { id: "c1" }. Needed to link to a dynamic parent. */
  params?: Record<string, string>;
}

/** Shared body for screens that are not built yet: a header and an empty state. */
export function PlaceholderPage({ pageId, params = {} }: PlaceholderPageProps) {
  const page = PAGES.find((p) => p.id === pageId);
  if (!page) notFound();

  const parent = page.hidden && page.parent ? PAGES.find((p) => p.id === page.parent) : undefined;
  const breadcrumb = parent ? <Link href={fillPath(parent.path, params)}>{parent.label}</Link> : undefined;
  const sectionLabel = SECTIONS.find((s) => s.id === page.section)?.label ?? page.section;
  const phase = placeholderPhase(page.section);

  return (
    <>
      <PageHead title={page.label} subtitle={`${sectionLabel} section`} breadcrumb={breadcrumb} />
      <EmptyState title="This screen is being built." description={`Phase ${phase} in the workplan`} />
    </>
  );
}
