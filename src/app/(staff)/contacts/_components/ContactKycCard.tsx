import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";

export interface ContactKycForm {
  id: string;
  title: string;
  linkedAt: Date;
  submittedAt: Date | null;
}

export interface ContactKycCardProps {
  forms: readonly ContactKycForm[];
}

// "KYC/CDD forms" (mockup): the forms offered to this contact, one row each with when the answer came in and a
// "Linked" pill. A form still waiting for an answer says so.
export function ContactKycCard({ forms }: ContactKycCardProps) {
  return (
    <Card title="KYC/CDD forms" subtitle="Form answers offered as suggested updates, one field at a time">
      {forms.length === 0 ? (
        <EmptyState title="No forms linked yet" description="A form appears here after a pipeline stage sends it to this contact." />
      ) : (
        <div className="list">
          {forms.map((form) => (
            <ListRow
              key={form.id}
              title={form.title}
              subtitle={form.submittedAt ? "Submitted " + formatDate(form.submittedAt) + " · linked" : "Link sent " + formatDate(form.linkedAt) + " · waiting for an answer"}
              right={<Pill tone={form.submittedAt ? "green" : "amber"}>{form.submittedAt ? "Linked" : "Waiting"}</Pill>}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
