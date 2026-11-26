import { hashPassword } from "@/lib/auth/hash-password";
import { db } from "@/lib/db/client";
import { uniqueSuffix } from "./unique-suffix";

export async function makeUser(
  options: { password?: string; name?: string; mustChangePassword?: boolean; status?: "ACTIVE" | "DISABLED" } = {},
) {
  const passwordHash = await hashPassword(options.password ?? "Start-Password-1");
  return db.user.create({
    data: {
      email: "user-" + uniqueSuffix() + "@example.test",
      name: options.name ?? "Mei Ling Tan",
      passwordHash,
      mustChangePassword: options.mustChangePassword ?? false,
      status: options.status ?? "ACTIVE",
    },
  });
}
