// Runs a count loader and returns 0 when it fails, for example without permission.
export async function zeroOnError(load: () => Promise<number>): Promise<number> {
  try {
    return await load();
  } catch {
    return 0;
  }
}
