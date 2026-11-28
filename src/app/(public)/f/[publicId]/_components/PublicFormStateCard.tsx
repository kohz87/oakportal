import { AuthCard } from "@/components/auth/AuthCard";
import { DEAD_LINK_TEXT, DEAD_LINK_TITLE } from "@/lib/labels/dead-link-text";

export interface PublicFormStateCardProps {
  kind: "closed" | "link-invalid";
  title: string;
}

// Shown when a form is not taking answers, or a personal link is no longer open. Says nothing about staff.
export function PublicFormStateCard({ kind, title }: PublicFormStateCardProps) {
  if (kind === "link-invalid") {
    return (
      <AuthCard title={DEAD_LINK_TITLE} subtitle={DEAD_LINK_TEXT} />
    );
  }
  return <AuthCard title={title} subtitle="This form is no longer taking answers. Ask the person who sent it if you still need to respond." />;
}
