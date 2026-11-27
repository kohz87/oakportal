import { AuthCard } from "@/components/auth/AuthCard";

export interface PublicThanksCardProps {
  companyName: string;
}

// Shown once every item on the checklist has been received.
export function PublicThanksCard({ companyName }: PublicThanksCardProps) {
  return <AuthCard title="Thank you" subtitle={"We have everything we need for " + companyName.replace(/\.+$/, "") + "."} />;
}
