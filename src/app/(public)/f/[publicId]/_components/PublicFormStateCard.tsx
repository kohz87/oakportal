import { AuthCard } from "@/components/auth/AuthCard";

export interface PublicFormStateCardProps {
  kind: "closed" | "link-invalid";
  title: string;
}

// Shown when a form is not taking answers, or a personal link is no longer open. Says nothing about staff.
export function PublicFormStateCard({ kind, title }: PublicFormStateCardProps) {
  if (kind === "link-invalid") {
    return (
      <AuthCard title="This link is not active" subtitle="It may have been used already or expired. Ask the person who sent it for a new link." />
    );
  }
  return <AuthCard title={title} subtitle="This form is no longer taking answers. Ask the person who sent it if you still need to respond." />;
}
