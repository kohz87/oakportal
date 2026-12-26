import Link from "next/link";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

// The templates and services a section is used in, each a link.
export function SectionUsedInCard({ users: { templates, services } }: { users: SectionUsers }) {
  if (templates.length + services.length === 0) return null;
  return (
    <section className="card tpl-lib-card">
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
    </section>
  );
}
