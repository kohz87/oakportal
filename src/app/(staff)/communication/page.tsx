import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export const metadata: Metadata = { title: "Communication · Oakportal" };

export default function Page() {
  return <PlaceholderPage pageId="communication" />;
}
