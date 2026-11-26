"use server";

import { revalidatePath } from "next/cache";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readSession } from "@/lib/auth/read-session";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ConnectorTestResultDto } from "@/server/connectors/connector-dto";
import { testConnector } from "@/server/connectors/test-connector";

export type TestConnectorActionResult = { ok: true; result: ConnectorTestResultDto } | { ok: false; error: string };

// Runs the connection test of one saved connector. With sendToMe, an SMTP test also mails the signed-in person.
export async function testConnectorAction(connectorId: string, sendToMe: boolean): Promise<TestConnectorActionResult> {
  try {
    const ctx = await requireCtx();
    const session = sendToMe ? await readSession() : null;
    const result = await testConnector(ctx, { connectorId, testRecipient: session?.user.email });
    revalidatePath("/setup/connectors");
    return { ok: true, result };
  } catch (err) {
    return { ok: false, error: mapActionError(err).error };
  }
}
