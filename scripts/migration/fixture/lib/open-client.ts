import { Client } from "pg";

/** Opens a pg client. Callers pass URLs already checked by the guards. */
export async function openClient(url: string): Promise<Client> {
  const client = new Client({ connectionString: url });
  await client.connect();
  return client;
}
