import { Client } from "pg";
import { parseCheckedPgUrl } from "@/lib/db/parse-checked-pg-url";

/** Opens a pg client with the checked host, port, database and user (no query parameters or PG* variables). */
export async function openClient(url: string): Promise<Client> {
  const client = new Client(parseCheckedPgUrl(url, "fixture connection"));
  await client.connect();
  return client;
}
