import Link from "next/link";
import { countNoun } from "@/lib/labels/count-noun";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

// The templates and services a section is used in, each a link; those the person may not see are counted. On a small screen it stands under the wording (templates.css).
export function SectionUsedInCard({ users: { count, templates, serviceCount, services } }: { users: SectionUsers }) {
  if (count + serviceCount === 0) return null;
  const unseen = [...(count > templates.length ? [countNoun(count, "template")] : []), ...(serviceCount > services.length ? [countNoun(serviceCount, "service")] : [])];
  return (
    <section className="card tpl-lib-card tpl-lib-used">
      <h2>Used in</h2>
      <div className="tpl-lib-links">
        {templates.map(({ id, name }) => (
          <Link key={id} href={"/setup/templates/" + id}>
            {name}
          </Link>
        ))}
        {services.map((name, index) => (
          <Link key={index} href="/setup/catalog">
            {name + ", scope of work"}
          </Link>
        ))}
      </div>
      {unseen.length > 0 ? <p className="foot-note">{(services.length + templates.length > 0 ? "And " : "") + unseen.join(" and ") + " your role can't see."}</p> : null}
    </section>
  );
}
