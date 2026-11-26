"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { addAcraAsProspectAction, type AddAsProspectState } from "../actions/add-acra-as-prospect-action";

export interface AddAsProspectButtonProps {
  uen: string;
  name: string;
  entityType: string;
  companyTypeDescription?: string | null;
}

const INITIAL: AddAsProspectState = {};

export function AddAsProspectButton({ uen, name, entityType, companyTypeDescription }: AddAsProspectButtonProps) {
  const [state, formAction, pending] = useActionState(addAcraAsProspectAction, INITIAL);
  return (
    <form action={formAction}>
      <input type="hidden" name="uen" value={uen} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="companyTypeDescription" value={companyTypeDescription ?? ""} />
      <Button type="submit" size="sm" disabled={pending}>
        Add as prospect
      </Button>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
