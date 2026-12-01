"use client";

import { useEffect, useRef, useState } from "react";
import { Card, Field, TextInput } from "@/components/ui";
import type { CompanyFormCardProps } from "../_lib/company-form-card-props";
import { firstFieldError } from "../_lib/first-field-error";
import { addressStarted } from "./address-started";
import { FieldError } from "./FieldError";

// "Addresses and activity" (mockup): the Singapore registered address (leave every field blank to record none) and
// the primary activity as an SSIC code with its description. The postal code and street name carry a red star as soon as any
// address box has something in it (they go together; a blank address is recorded as none).
export function CompanyFormAddressCard({ values, errors }: CompanyFormCardProps) {
  const [started, setStarted] = useState(addressStarted([values.addrPostalCode, values.addrStreetName, values.addrBlock, values.addrLevel, values.addrUnit, values.addrBuilding].map((value) => ({ value }))));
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
    <Card title="Addresses and activity">
      <div className="grid co-field-grid-sm" ref={grid} onInput={look}>
        <Field label="Postal code">
          <TextInput name="addrPostalCode" inputMode="numeric" required={started} placeholder="e.g. 049712" defaultValue={values.addrPostalCode} />
          <FieldError name="registeredAddress.postalCode" message={err("postalCode")} />
        </Field>
        <Field label="Block">
          <TextInput name="addrBlock" defaultValue={values.addrBlock} />
        </Field>
        <Field label="Street name">
          <TextInput name="addrStreetName" placeholder="e.g. Kopi Lane" required={started} defaultValue={values.addrStreetName} />
          <FieldError name="registeredAddress.streetName" message={err("streetName")} />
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
