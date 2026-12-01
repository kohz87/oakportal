import { mapAcraEntityType } from "@/lib/companies/map-acra-entity-type";
import { ssicOrNull } from "@/lib/companies/ssic-or-null";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

export interface AcraPrefill {
  name: string;
  entityType: string;
  incorporationDate: string | null;
  primarySsicCode: string | null;
  primarySsicDescription: string | null;
  registeredAddress: {
    block: string | null;
    streetName: string;
    level: string | null;
    unit: string | null;
    buildingName: string | null;
    postalCode: string;
  } | null;
  dataAsOf: string;
}

// Reads the local ACRA mirror only (no network call), so a new company form can start filled in. Returns null when the caller
// may not read ACRA data or the UEN is not in the mirror. Values that do not fit the company form are left out, not guessed.
export async function loadAcraPrefill(ctx: Ctx, uen: string): Promise<AcraPrefill | null> {
  if (!(await hasPermission(ctx, "acra", "read"))) return null;
  const row = await getScopedDb(ctx).acraEntity.findFirst({
    where: { uen },
    select: {
      entityName: true,
      entityType: true,
      companyTypeDescription: true,
      registrationIncorporateDate: true,
      block: true,
      streetName: true,
      levelNo: true,
      unitNo: true,
      buildingName: true,
      postalCode: true,
      primarySsicCode: true,
      primarySsicDescription: true,
      dataAsOf: true,
    },
  });
  if (!row) return null;
  const day = row.registrationIncorporateDate ?? "";
  const postal = row.postalCode ?? "";
  const address =
    row.streetName && /^\d{6}$/.test(postal)
      ? {
          block: row.block || null,
          streetName: row.streetName,
          level: row.levelNo || null,
          unit: row.unitNo || null,
          buildingName: row.buildingName || null,
          postalCode: postal,
        }
      : null;
  return {
    name: row.entityName,
    entityType: mapAcraEntityType(row.entityType, row.companyTypeDescription ?? ""),
    incorporationDate: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null,
    primarySsicCode: ssicOrNull(row.primarySsicCode),
    primarySsicDescription: row.primarySsicDescription || null,
    registeredAddress: address,
    dataAsOf: row.dataAsOf,
  };
}
