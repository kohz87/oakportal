import type { getScopedDb } from "@/lib/db/scoped";

type ScopedClient = ReturnType<typeof getScopedDb>;

// The client a scoped transaction callback receives: the model delegates without the connection methods.
export type ScopedTx = Omit<ScopedClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;
