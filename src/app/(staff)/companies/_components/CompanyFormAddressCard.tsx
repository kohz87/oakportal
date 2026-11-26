import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// Registered address (Singapore). Leave every field blank to record no address.
export function CompanyFormAddressCard({ values, errors }: CompanyFormCardProps) {
  const err = (name: string) => firstFieldError(errors, ["registeredAddress." + name]);
  return (
    <Card title="Registered address">
      <div className="grid co-field-grid">
        <Field label="Postal code">
          <TextInput name="addrPostalCode" inputMode="numeric" placeholder="049712" defaultValue={values.addrPostalCode} />
          <FieldError message={err("postalCode")} />
        </Field>
        <Field label="Block">
          <TextInput name="addrBlock" defaultValue={values.addrBlock} />
        </Field>
        <Field label="Street name">
          <TextInput name="addrStreetName" placeholder="Kopi Lane" defaultValue={values.addrStreetName} />
          <FieldError message={err("streetName")} />
        </Field>
        <Field label="Level">
          <TextInput name="addrLevel" defaultValue={values.addrLevel} />
        </Field>
        <Field label="Unit">
          <TextInput name="addrUnit" defaultValue={values.addrUnit} />
        </Field>
        <Field label="Building name">
          <TextInput name="addrBuilding" defaultValue={values.addrBuilding} />
        </Field>
      </div>
    </Card>
  );
}
