import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export const metadata: Metadata = { title: "Audit logs · Oakportal" };

export default function Page() {
  return <PlaceholderPage pageId="audit" />;
}
