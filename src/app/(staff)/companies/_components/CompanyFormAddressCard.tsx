import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { FieldError } from "./FieldError";

// "Addresses and activity" (mockup): the Singapore registered address (leave every field blank to record none) and
// the primary activity as an SSIC code with its description.
export function CompanyFormAddressCard({ values, errors }: CompanyFormCardProps) {
  const err = (name: string) => firstFieldError(errors, ["registeredAddress." + name]);
  return (
    <Card title="Addresses and activity">
      <div className="grid co-field-grid-sm">
        <Field label="Postal code">
          <TextInput name="addrPostalCode" inputMode="numeric" placeholder="e.g. 049712" defaultValue={values.addrPostalCode} />
          <FieldError name="registeredAddress.postalCode" message={err("postalCode")} />
        </Field>
        <Field label="Block">
          <TextInput name="addrBlock" defaultValue={values.addrBlock} />
        </Field>
        <Field label={<>Street name<span style={{ color: "var(--red)", fontWeight: 700 }} title="Needed when you enter an address"> *</span></>}>
          <TextInput name="addrStreetName" placeholder="e.g. Kopi Lane" defaultValue={values.addrStreetName} />          <FieldError name="registeredAddress.streetName" message={err("streetName")} />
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
      <div className="grid co-field-grid">
        <Field label="Primary activity (SSIC)">
          <TextInput name="primarySsicCode" inputMode="numeric" maxLength={5} placeholder="e.g. 62011" defaultValue={values.primarySsicCode} />
          <FieldError name="primarySsicCode" message={firstFieldError(errors, ["primarySsicCode"])} />
        </Field>
        <Field label="Activity description">
          <TextInput name="primarySsicDescription" placeholder="e.g. Software development" defaultValue={values.primarySsicDescription} />
          <FieldError name="primarySsicDescription" message={firstFieldError(errors, ["primarySsicDescription"])} />
        </Field>
      </div>
    </Card>
  );
}
