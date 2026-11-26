import { Button, Field, TextInput } from "@/components/ui";

// Plain GET form that filters the roster by client name.
export function ServicesSearchForm({ q }: { q?: string }) {
  return (
    <form method="get" action="/services" className="work-filter">
      <Field label="Search clients">
        <TextInput name="q" type="search" defaultValue={q ?? ""} placeholder="Search companies" maxLength={100} />
      </Field>
      <Button type="submit">Search</Button>
    </form>
  );
}
