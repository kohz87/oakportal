import { hash } from "bcryptjs";

const PASSWORD_COST = 12;

export function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_COST);
}
