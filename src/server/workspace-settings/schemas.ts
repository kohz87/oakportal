import { z } from "zod";

export const workspaceNameSchema = z.object({
  name: z.string().trim().min(2, "Enter the firm name.").max(120, "Use 120 characters or fewer."),
});

// Blank means "not set". The UEN is Singapore-style letters and digits, so a stray symbol is caught here.
export const workspaceFirmSchema = z.object({
  firmAddress: z.string().trim().max(300, "Use 300 characters or fewer.").transform((v) => (v === "" ? null : v)),
  firmUen: z
    .string()
    .trim()
    .max(20, "Use 20 characters or fewer.")
    .regex(/^[A-Za-z0-9-]*$/, "Use letters and digits only.")
    .transform((v) => (v === "" ? null : v.toUpperCase())),
});

export const esigningCcEntrySchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address.").max(254)),
  always: z.boolean(),
});

export const esigningCcSchema = z.object({
  emails: z
    .array(z.string().trim().pipe(z.email("Enter a valid email address.").max(254)))
    .max(10, "Use at most 10 addresses.")
    .refine((emails) => new Set(emails.map((email) => email.toLowerCase())).size === emails.length, "That address is already on the list."),
});
