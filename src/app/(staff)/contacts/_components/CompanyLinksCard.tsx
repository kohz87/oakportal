import Link from "next/link";
import { Card, EmptyState, ListRow } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { LinkCompanyButton } from "./LinkCompanyButton";
import { UnlinkCompanyButton } from "./UnlinkCompanyButton";

export interface CompanyLinkView {
  linkId: string;
  companyId: string;
  name: string;
  relationship: string;
  isPrimary: boolean;
  isPoc: boolean;
}

export interface CompanyLinksCardProps {
  contactId: string;
  links: readonly CompanyLinkView[];
  companyOptions: readonly { value: string; label: string }[] | null;
  /** Current officer roles and shareholdings by company id, for the subtitle ("Director"). */
  roles?: ReadonlyMap<string, readonly string[]>;
}

// Companies this contact holds a role at. The link form is hidden when the person cannot read companies.
export function CompanyLinksCard({ contactId, links, companyOptions, roles }: CompanyLinksCardProps) {
  return (
    <Card
      title="Companies"
      subtitle="Roles held"
      actions={
        <LinkCompanyButton contactId={contactId} companies={companyOptions}>
          {links.map((link) => (
            <UnlinkCompanyButton key={link.linkId} contactId={contactId} companyId={link.companyId} relationship={link.relationship} name={link.name} />
          ))}
        </LinkCompanyButton>
      }
    >
      {links.length === 0 ? (
        <EmptyState title="Not linked to a company yet" />
      ) : (
        <div className="list">
          {links.map((link) => (
            <ListRow
              key={link.linkId}
              title={
                <Link href={"/companies/" + link.companyId} className="contact-link-ink" title={link.name}>
                  {shortCompanyName(link.name)}
                </Link>
              }
              subtitle={[roles?.get(link.companyId)?.join(" · ") || link.relationship, link.isPrimary ? "Primary" : "", link.isPoc ? "Point of contact" : ""]
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
