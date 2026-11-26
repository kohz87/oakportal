import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export const metadata: Metadata = { title: "Saved draft · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string; did: string }> }) {
  const { id, did } = await props.params;
  return <PlaceholderPage pageId="draftresp" params={{ id, did }} />;
}
