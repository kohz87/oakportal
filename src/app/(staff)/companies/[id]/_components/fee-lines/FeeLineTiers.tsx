"use client";

import { Field, SelectInput, TextInput } from "@/components/ui";
import type { TieredPricing } from "@/server/billing/tiered/tiered-pricing-types";
import { FEE_TIER_MODE_OPTIONS } from "./fee-line-options";
import { FEE_LINE_TIER_MAX_ROWS, FEE_LINE_TIER_MIN_ROWS } from "./read-fee-line-tiers";

export interface FeeLineTiersProps {
  tiers: TieredPricing | null;
}

// The quantity tier table of a fee line: pricing mode, what is counted, and at least five tier rows (more when the fee already has more).
export function FeeLineTiers({ tiers }: FeeLineTiersProps) {
  const rows = Math.min(Math.max(FEE_LINE_TIER_MIN_ROWS, tiers?.tiers.length ?? 0), FEE_LINE_TIER_MAX_ROWS);
  return (
    <fieldset className="svc-form fieldset-plain">
      <legend className="foot-note">Tiers</legend>
      <input type="hidden" name="tierRows" value={rows} />
      <div className="svc-two">
        <Field label="Pricing">
          <SelectInput name="tierMode" options={FEE_TIER_MODE_OPTIONS} defaultValue={tiers?.mode ?? "VOLUME"} />
        </Field>
        <Field label="What is counted">
          <TextInput name="unitLabel" maxLength={100} placeholder="transaction" defaultValue={tiers?.unitLabel ?? ""} />
        </Field>
      </div>
      {Array.from({ length: rows }, (_, index) => {
        const tier = tiers?.tiers[index];
        return (
          <div className="svc-two" key={index}>
            <Field label={"Up to (tier " + (index + 1) + ")"}>
              <TextInput name={"tier" + index + "UpTo"} inputMode="decimal" placeholder="blank for no limit" defaultValue={tier?.upTo ?? ""} />
            </Field>
            <Field label="Flat fee and per unit">
              <span className="svc-two">
                <TextInput name={"tier" + index + "Flat"} inputMode="decimal" placeholder="0" aria-label="Flat fee" defaultValue={tier?.flatAmount ?? ""} />
                <TextInput name={"tier" + index + "Unit"} inputMode="decimal" placeholder="0" aria-label="Per unit" defaultValue={tier?.unitAmount ?? ""} />
              </span>
            </Field>
          </div>
        );
      })}
    </fieldset>
  );
}
