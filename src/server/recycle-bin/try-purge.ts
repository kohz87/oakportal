import { isForeignKeyError } from "./is-foreign-key-error";

// Runs one purge. A record that is still referenced (a foreign-key failure) is left in place and reported as false;
// any other error is a real failure and is thrown.
export async function tryPurge(run: () => Promise<boolean>): Promise<boolean> {
  try {
    return await run();
  } catch (err) {
    if (isForeignKeyError(err)) return false;
    throw err;
  }
}
