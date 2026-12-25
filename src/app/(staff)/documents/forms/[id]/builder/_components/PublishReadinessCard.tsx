import type { FormStatus } from "@/generated/prisma/enums";
import type { Readiness } from "@/server/forms/readiness-types";
import { Card, Icon, InfoTip, Pill } from "@/components/ui";

export interface PublishReadinessCardProps {
  readiness: Readiness;
  status: FormStatus;
}

// What stops the form from publishing (blockers) and what is worth a look (warnings), each with the link to its question under it.
export function PublishReadinessCard({ readiness, status }: PublishReadinessCardProps) {
  const blockers = readiness.blockers.length > 0;
  const items = [
    ...readiness.blockers.map((item) => ({ item, blocker: true })),
    ...readiness.warnings.map((item) => ({ item, blocker: false })),
  ];
  return (
    <Card
      title="Ready to publish?"
      actions={<InfoTip label="About the publishing checks">Blockers stop publishing. Warnings are worth a look.</InfoTip>}
    >
      <p>
        {blockers ? <Pill tone="amber">Needs attention</Pill> : status === "PUBLISHED" ? <Pill tone="green">Published</Pill> : <Pill tone="green">Ready</Pill>}
      </p>
      {items.length === 0 ? (
        <p className="foot-note">Nothing to fix.</p>
      ) : (
        <ul className="list">
          {items.map(({ item, blocker }, index) => (
            <li key={index} className="li">
              <Icon name={blocker ? "alert" : "info"} size={16} />
              <span className="a">
                <span className="sr-only">{blocker ? "Blocker: " : "Warning: "}</span>
                {item.message}
                {item.fieldId ? <a href={"#field-" + item.fieldId}>Go to question</a> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

