import { Field, TextInput } from "@/components/ui";
import type { FixedCompany } from "./fixed-company";

// The company line of a dialog opened from a company page: its name (read only) and the id the form sends.
export function FixedCompanyField({ company, label = "Company" }: { company: FixedCompany; label?: string }) {
  return (
    <Field label={label}>
      <TextInput value={company.name} readOnly />
      <input type="hidden" name="companyId" value={company.id} />
    </Field>
  );
}
