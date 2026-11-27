import type { Client } from "pg";

// Workspaces of the fixture are the rows of its tenants table.
export async function readFixtureWorkspaces(client: Client): Promise<Array<{ id: string; name: string }>> {
  const result = await client.query<{ id: string; name: string }>("SELECT id, name FROM tenants ORDER BY id");
  return result.rows;
}
