import { Button, SearchBox, SelectInput, type SelectOption } from "@/components/ui";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultFilterFormProps {
  params: VaultListParams;
  companies: SelectOption[];
  categories: SelectOption[];
}

// A plain GET form, so the filters work without script. Status and view travel as hidden fields.
export function VaultFilterForm({ params, companies, categories }: VaultFilterFormProps) {
  return (
    <form method="get" action="/documents/vault" role="search" className="acts">
      {params.view !== "queue" ? <input type="hidden" name="view" value={params.view} /> : null}
      {params.status !== "all" ? <input type="hidden" name="status" value={params.status} /> : null}
      <SearchBox
        type="search"
        name="q"
        placeholder={params.view === "search" ? "Search inside documents" : "Search file name or text"}
        defaultValue={params.q}
        autoComplete="off"
      />
      <SelectInput
        name="category"
        aria-label="Category"
        defaultValue={params.category}
        options={[{ value: "", label: "All categories" }, ...categories]}
      />
      <SelectInput
        name="companyId"
        aria-label="Company"
        defaultValue={params.companyId}
        options={[{ value: "", label: "All companies" }, ...companies]}
      />
      <Button type="submit">Apply</Button>
    </form>
  );
}
