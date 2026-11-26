import { hash } from "bcryptjs";

/** The made-up password every fixture user shares. It only exists in this fixture. */
const FIXTURE_PASSWORD = "Fixture-Only-Pass-2026";

export async function hashFixturePassword(): Promise<string> {
  return hash(FIXTURE_PASSWORD, 10);
}
