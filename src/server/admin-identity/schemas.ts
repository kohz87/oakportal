// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import { z } from "zod";

const id = (label: string) => z.string().min(1, "Choose " + label + ".").max(64);

export const roleNameSchema = z
  .string()
  .trim()
  .min(2, "Role name needs at least 2 characters.")
  .max(60, "Keep the role name under 60 characters.");

export const inviteUserSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120, "Keep the name under 120 characters."),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  roleId: id("a role"),
});

export const memberSchema = z.object({ userId: id("a person") });

export const updateMemberRoleSchema = z.object({ userId: id("a person"), roleId: id("a role") });

export const roleIdSchema = z.object({ roleId: id("a role") });

export const createRoleSchema = z.object({
  name: roleNameSchema,
  description: z.string().trim().max(200, "Keep the description under 200 characters.").default(""),
});

export const renameRoleSchema = z.object({ roleId: id("a role"), name: roleNameSchema });

export const setRolePermissionsSchema = z.object({
  roleId: id("a role"),
  grants: z.array(z.string().max(80)).max(200),
});
