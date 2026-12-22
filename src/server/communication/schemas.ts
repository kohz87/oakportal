import { z } from "zod";
import { sentAtSchema } from "./sent-at-schema";

export const COMMUNICATION_CHANNELS = ["EMAIL_CHANNEL", "PORTAL_MESSAGE_CHANNEL", "SMS_CHANNEL", "CALL", "MEETING", "NOTE"] as const;
// The channels people log by hand (and may later edit or remove). Email belongs to the mailbox and to client emails the app sent;
// those are records of what was sent and are never edited here.
export const MANUAL_CHANNELS = ["CALL", "MEETING", "NOTE"] as const;
export const COMMUNICATION_DIRECTIONS = ["INBOUND", "OUTBOUND"] as const;

export const listCommunicationsSchema = z
  .object({
    companyId: z.string().min(1).max(64).optional(),
    // Several companies at once (a contact's companies); ignored when companyId is given.
    companyIds: z.array(z.string().min(1).max(64)).max(100).optional(),
    channel: z.enum(COMMUNICATION_CHANNELS).optional(),
    // Any of these channels (used when channel is not given): the calls, meetings and notes list asks for the non-email ones here.
    channels: z.array(z.enum(COMMUNICATION_CHANNELS)).min(1).max(6).optional(),
    direction: z.enum(COMMUNICATION_DIRECTIONS).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    limit: z.number().int().min(1).max(200).default(100),
    /** Which page of `limit` rows, from 1. */
    page: z.number().int().min(1).max(100000).default(1),
    /** Only these communications (a page already put in order by a column sort). */
    ids: z.array(z.string().min(1).max(64)).max(200).optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, { message: "From must be on or before to", path: ["to"] });

// Changes to a call, meeting or note that staff logged by hand, including when it happened (left out or blank keeps it).
export const updateCommunicationSchema = z.object({
  communicationId: z.string().min(1).max(64),
  channel: z.enum(MANUAL_CHANNELS),
  direction: z.enum(COMMUNICATION_DIRECTIONS),
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1, "Enter some notes.").max(20000),
  sentAt: sentAtSchema.optional(),
});

export const removeCommunicationSchema = z.object({ communicationId: z.string().min(1).max(64) });

export const logCommunicationSchema = z.object({
  companyId: z.string().min(1).max(64),
  channel: z.enum(COMMUNICATION_CHANNELS),
  direction: z.enum(COMMUNICATION_DIRECTIONS),
  subject: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1, "Enter some notes.").max(20000),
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
