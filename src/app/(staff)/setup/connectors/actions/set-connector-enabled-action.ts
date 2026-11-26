"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { setConnectorEnabled } from "@/server/connectors/set-connector-enabled";
import type { ConnectorToggleResult } from "./set-connector-default-action";

// Switches a connector on or off.
export async function setConnectorEnabledAction(connectorId: string, enabled: boolean): Promise<ConnectorToggleResult> {
  try {
    const ctx = await requireCtx();
    await setConnectorEnabled(ctx, { connectorId, enabled });
    revalidatePath("/setup/connectors");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapActionError(err).error };
  }
}
