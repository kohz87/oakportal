import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export const metadata: Metadata = { title: "Form response · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string; rid: string }> }) {
  const { id, rid } = await props.params;
  return <PlaceholderPage pageId="response" params={{ id, rid }} />;
}
