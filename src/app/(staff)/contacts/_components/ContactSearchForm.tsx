import { SearchBox } from "@/components/ui";

export interface ContactSearchFormProps {
  search: string;
  contactType?: string;
}

// Plain GET form: searching keeps the type filter, and works without JavaScript.
export function ContactSearchForm({ search, contactType }: ContactSearchFormProps) {
  return (
    <form action="/contacts" method="get" role="search" className="acts">
      <SearchBox name="q" defaultValue={search} placeholder="Search name, email, ID number" />
      {contactType ? <input type="hidden" name="type" value={contactType} /> : null}
    </form>
  );
}
