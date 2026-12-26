import { countNoun } from "@/lib/labels/count-noun";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

// The templates that print a section and the services it is the scope of work of, by name; those the person may not see are only counted.
export function SectionUserNames({ users: { count, templates, serviceCount, services } }: { users: SectionUsers }) {
  return (
    <>
      {templates.length > 0 ? (
        <ul className="tpl-sec-names">
          {templates.map((template) => (
            <li key={template.id}>{template.name}</li>
          ))}
        </ul>
      ) : null}
      {count > templates.length ? <p className="mut">Your role can&apos;t see templates, so their names are not shown.</p> : null}
      {services.length > 0 ? (
        <>
          <p>{services.length === 1 ? "It is the scope of work of this service:" : "It is the scope of work of these services:"}</p>
          <ul className="tpl-sec-names">
            {services.map((service, index) => (
              <li key={index}>{service}</li>
            ))}
          </ul>
        </>
      ) : null}
      {serviceCount > services.length ? <p className="mut">{"It is the scope of work of " + countNoun(serviceCount, "service") + ". Your role can't see the service catalogue, so the names are not shown."}</p> : null}
    </>
  );
}
