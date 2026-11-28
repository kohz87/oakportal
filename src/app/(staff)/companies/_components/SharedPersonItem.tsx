import Link from "next/link";
import type { SharedPerson } from "@/server/relationships/list-shared-people";
import { groupCompaniesByRelationship } from "../_lib/group-companies-by-relationship";

// One person linked to several clients: name and client count, expanding to companies grouped by relationship.
export function SharedPersonItem({ person }: { person: SharedPerson }) {
  const groups = groupCompaniesByRelationship(person.companies);
  return (
    <details className="rel-item">
      <summary className="rel-sum">
        <span className="rel-name">{person.fullName}</span>
        <span className="rel-count">{person.companies.length} clients</span>
      </summary>
      <div className="rel-body">
        {groups.map((group) => (
          <div key={group.label} className="rel-group">
            <span className="rel-label">{group.label}</span>
            <ul className="rel-bullets">
              {group.companies.map((company) => (
                <li key={company.companyId}>
                  <Link href={"/companies/" + company.companyId}>{company.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <Link className="rel-open" href={"/contacts/" + person.contactId}>Open contact</Link>
      </div>
    </details>
  );
}
