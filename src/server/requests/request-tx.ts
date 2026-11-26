import type { getScopedDb } from "@/lib/db/scoped";

type ScopedClient = ReturnType<typeof getScopedDb>;

// The client a scoped transaction callback receives, the same shape as companies/scoped-tx.ts.
export type RequestTx = Omit<ScopedClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;
