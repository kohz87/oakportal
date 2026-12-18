"use client";

import { useEffect, useRef, useState } from "react";
import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyEditDefaults } from "../_lib/company-types";
import { firstFieldError } from "../_lib/first-field-error";
import { addressStarted } from "./address-started";
import { FieldError } from "./FieldError";

export interface CompanyEditAddressCardProps {
  values: CompanyEditDefaults;
  errors: Record<string, string[]> | undefined;
}

// Addresses: the registered address. Leave every box blank to record none; once any box has text the postal code and street
// name are needed. The country is always Singapore and is shown, not posted.
export function CompanyEditAddressCard({ values, errors }: CompanyEditAddressCardProps) {
  const [started, setStarted] = useState(
    addressStarted([values.addrPostalCode, values.addrStreetName, values.addrBlock, values.addrLevel, values.addrUnit, values.addrBuilding].map((value) => ({ value }))),
  );
  const grid = useRef<HTMLDivElement>(null);
  const look = () => setStarted(addressStarted(grid.current?.querySelectorAll<HTMLInputElement>('input[name^="addr"]') ?? []));
  // A form reset (after a save that leaves the form open) fires no input event: look again once the boxes have their saved values back.
  useEffect(() => {
    const form = grid.current?.closest("form");
    const onReset = () => setTimeout(() => setStarted(addressStarted(grid.current?.querySelectorAll<HTMLInputElement>('input[name^="addr"]') ?? [])), 0);
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);
  const err = (name: string) => firstFieldError(errors, ["registeredAddress." + name]);
  return (
    <Card title="Addresses" className="co-span-2">
      <div className="co-edit-fields" ref={grid} onInput={look}>
        <div className="co-row co-row-street">
          <Field label="Block">
            <TextInput name="addrBlock" autoComplete="off" defaultValue={values.addrBlock} />
          </Field>
          <Field label="Street name">
            <TextInput name="addrStreetName" placeholder="e.g. Kopi Lane" required={started} defaultValue={values.addrStreetName} />
            <FieldError name="registeredAddress.streetName" message={err("streetName")} />
          </Field>
        </div>
        <div className="co-row co-row-3">
          <Field label="Building name">
            <TextInput name="addrBuilding" autoComplete="off" defaultValue={values.addrBuilding} />
          </Field>
          <Field label="Level">
            <TextInput name="addrLevel" autoComplete="off" defaultValue={values.addrLevel} />
          </Field>
          <Field label="Unit">
            <TextInput name="addrUnit" autoComplete="off" defaultValue={values.addrUnit} />
          </Field>
        </div>
        <div className="co-row">
          <Field label="Country">
            <TextInput readOnly aria-readonly="true" defaultValue={values.addrCountry} title="The registered office is in Singapore" />
          </Field>
          <Field label="Postal code">
            <TextInput name="addrPostalCode" inputMode="numeric" required={started} placeholder="e.g. 049712" defaultValue={values.addrPostalCode} />
            <FieldError name="registeredAddress.postalCode" message={err("postalCode")} />
          </Field>
        </div>
      </div>
    </Card>
  );
}
