import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export const metadata: Metadata = { title: "MCP and agents · Oakportal" };

export default function Page() {
  return <PlaceholderPage pageId="mcp" />;
}
