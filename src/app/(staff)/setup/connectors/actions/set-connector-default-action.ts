"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { setConnectorDefault } from "@/server/connectors/set-connector-default";

export type ConnectorToggleResult = { ok: true } | { ok: false; error: string };

// Makes a connector the default of its type.
export async function setConnectorDefaultAction(connectorId: string): Promise<ConnectorToggleResult> {
  try {
    const ctx = await requireCtx();
    await setConnectorDefault(ctx, { connectorId });
    revalidatePath("/setup/connectors");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapActionError(err).error };
  }
}
