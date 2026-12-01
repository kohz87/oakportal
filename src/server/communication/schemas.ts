import { z } from "zod";
import { sentAtSchema } from "./sent-at-schema";

export const COMMUNICATION_CHANNELS = ["EMAIL_CHANNEL", "PORTAL_MESSAGE_CHANNEL", "SMS_CHANNEL", "CALL", "MEETING", "NOTE"] as const;
export const COMMUNICATION_DIRECTIONS = ["INBOUND", "OUTBOUND"] as const;

export const listCommunicationsSchema = z
  .object({
    companyId: z.string().min(1).max(64).optional(),
    channel: z.enum(COMMUNICATION_CHANNELS).optional(),
    direction: z.enum(COMMUNICATION_DIRECTIONS).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    limit: z.number().int().min(1).max(200).default(100),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, { message: "From must be on or before to", path: ["to"] });

export const logCommunicationSchema = z.object({
  companyId: z.string().min(1).max(64),
  channel: z.enum(COMMUNICATION_CHANNELS),
  direction: z.enum(COMMUNICATION_DIRECTIONS),
  subject: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).max(20000),
  // The sender address of an email; shown as "From" in Matched emails. Left out for calls, meetings and notes.
  // Stored in lower case, so the same sender is one address however it was typed.
  fromEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)).optional(),
  toEmails: z.array(z.email().max(254)).max(50).default([]),
  sentAt: sentAtSchema.optional(),
});

// An email to people linked to one live company. Recipients are chosen by contact id only: the server looks up each address on
// file, so an agent cannot name an address. Ten is the most in one send.
export const sendClientEmailSchema = z.object({
  companyId: z.string().min(1).max(64),
  contactIds: z
    .array(z.string().min(1).max(64))
    .min(1)
    .max(10)
    .refine((ids) => new Set(ids).size === ids.length, { message: "Pick each contact once." }),
  subject: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((text) => !/[\r\n]/.test(text), { message: "The subject must be one line." }),
  body: z.string().trim().min(1).max(8000),
});
