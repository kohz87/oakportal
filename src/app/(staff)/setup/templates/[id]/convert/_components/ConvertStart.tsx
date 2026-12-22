import { Card, ListRow, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { MadeVersion } from "@/server/templates/convert-word/list-conversions";
import { ConvertButton } from "./ConvertButton";

export interface ConvertStartProps {
  templateId: string;
  /** Why it cannot be done now (no Word file), or null. */
  problem: string | null;
  canCreate: boolean;
  made: readonly MadeVersion[];
}

// On a Word template: what making an Oakportal version does, the button, and the versions already made from it.
export function ConvertStart({ templateId, problem, canCreate, made }: ConvertStartProps) {
  return (
    <>
      <Card title="Make an Oakportal version" subtitle="The Word template stays as it is and keeps working.">
        <div className="list">
          <ListRow title="A new template you can edit here" subtitle="Text, fields, lists, tables and conditions are brought over. Conditions become sections with a rule." />
          <ListRow title="Turned off to start with" subtitle="Nobody can use it for documents before it has been checked." />
          <ListRow title="A report of what to check" subtitle="It lists what prints differently, what was left out, and where in the text." />
        </div>
        {problem ? <p className="mut">{problem}</p> : canCreate ? <ConvertButton templateId={templateId} again={made.length > 0} /> : <p className="mut">Making one needs permission to create templates.</p>}
      </Card>
      {made.length > 0 ? (
        <Card title="Made from this Word template">
          <div className="list">
            {made.map((one) => (
              <ListRow
                key={one.id}
                href={"/setup/templates/" + one.id + "/convert"}
                title={one.name}
                subtitle={"Made " + formatDate(one.madeAt)}
                right={<Pill tone={one.isActive ? "green" : "grey"}>{one.isActive ? "Active" : "Inactive"}</Pill>}
              />
            ))}
          </div>
        </Card>
      ) : null}
    </>
  );
}
