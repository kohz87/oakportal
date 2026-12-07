import { hash } from "bcryptjs";

// Cost 12 in the app. Only under Vitest (NODE_ENV "test" and VITEST set, which Vitest does in every worker) the cost is
// 4, the lowest bcrypt allows: a pure-JavaScript cost-12 hash takes about 0.3 s, and the tests hash passwords hundreds
// of times. A test that checks the real cost sets OAKPORTAL_FULL_PASSWORD_COST=1. compare() reads the cost from the hash.
export function hashPassword(password: string): Promise<string> {
  const cheap = process.env.NODE_ENV === "test" && Boolean(process.env.VITEST) && process.env.OAKPORTAL_FULL_PASSWORD_COST !== "1";
  return hash(password, cheap ? 4 : 12);
}
