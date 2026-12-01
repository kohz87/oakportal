import type { Metadata } from "next";
import { pageTitle, type TitledRecord } from "./page-title";

// The generateMetadata of a page whose route is /…/[id]: the tab shows that record's name. Used as
// `export const generateMetadata = titleMetadata("company")`.
export function titleMetadata(kind: TitledRecord): (props: { params: Promise<{ id: string }> }) => Promise<Metadata> {
  return async (props) => ({ title: await pageTitle(kind, (await props.params).id) });
}
