import Link from "next/link";
import type { SharedAddress } from "@/server/relationships/list-shared-addresses";

// One address used by several clients: the address and client count, expanding to the companies using it.
export function SharedAddressItem({ address }: { address: SharedAddress }) {
  return (
    <details className="rel-item">
      <summary className="rel-sum">
        <span className="rel-name">{address.address}</span>
        <span className="rel-count">{address.companies.length} clients</span>
      </summary>
      <div className="rel-body">
        <ul className="rel-bullets">
          {address.companies.map((company) => (
            <li key={company.companyId}>
              <Link href={"/companies/" + company.companyId}>{company.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
