import { z } from "zod";
import { failedPasswordRules } from "./password-rules";

// A new password must pass every rule; each failing rule becomes its own form message.
export const newPasswordSchema = z.string().superRefine((value, ctx) => {
  for (const rule of failedPasswordRules(value)) {
    ctx.addIssue({ code: "custom", message: rule.message });
  }
});

export const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

export const requestResetSchema = z.object({
  email: z.email().max(254),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: newPasswordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: newPasswordSchema,
});
