import { AuthCard } from "@/components/auth/AuthCard";

export interface PublicFormThanksProps {
  title: string;
}

// Shown once a response is submitted. A reload of this page shows it again and does not submit anything.
export function PublicFormThanks({ title }: PublicFormThanksProps) {
  return <AuthCard title="Thank you" subtitle={"We have received your answers for " + title + "."} />;
}
