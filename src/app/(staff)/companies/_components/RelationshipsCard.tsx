import { Card, EmptyState } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { listSharedAddresses } from "@/server/relationships/list-shared-addresses";
import { listSharedPeople } from "@/server/relationships/list-shared-people";
import { loadIfPermitted } from "../_lib/load-if-permitted";
import { sortByClientCount } from "../_lib/sort-by-client-count";
import { RelationshipsSection } from "./RelationshipsSection";
import { SharedAddressItem } from "./SharedAddressItem";
import { SharedPersonItem } from "./SharedPersonItem";

export interface RelationshipsCardProps {
  ctx: Ctx;
}

// Side card on the Companies page: people linked to two or more companies, and addresses used by two or more.
// Each service needs its own permission (contacts read, companies read); a section the person cannot read is left out.
// Renders nothing when neither section is readable.
export async function RelationshipsCard({ ctx }: RelationshipsCardProps) {
  const [people, addresses] = await Promise.all([
    loadIfPermitted(() => listSharedPeople(ctx)),
    loadIfPermitted(() => listSharedAddresses(ctx)),
  ]);
  if (people === null && addresses === null) return null;
  const sortedPeople = sortByClientCount(people ?? [], (p) => p.companies.length, (p) => p.fullName);
  const sortedAddresses = sortByClientCount(addresses ?? [], (a) => a.companies.length, (a) => a.address);
  const empty = sortedPeople.length === 0 && sortedAddresses.length === 0;
  return (
    <Card title="Relationships" subtitle="People and addresses shared across clients">
      {empty ? (
        <EmptyState title="Nothing shared yet" description="People linked to two clients, and addresses used by two, appear here." />
      ) : (
        <div className="rel-card">
          {sortedPeople.length > 0 ? (
            <RelationshipsSection title="People" count={sortedPeople.length}>
              {sortedPeople.map((person) => <SharedPersonItem key={person.contactId} person={person} />)}
            </RelationshipsSection>
          ) : null}
          {sortedAddresses.length > 0 ? (
            <RelationshipsSection title="Shared addresses" count={sortedAddresses.length}>
              {sortedAddresses.map((address) => <SharedAddressItem key={address.address} address={address} />)}
            </RelationshipsSection>
          ) : null}
        </div>
      )}
    </Card>
  );
}
