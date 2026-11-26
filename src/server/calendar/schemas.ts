import { z } from "zod";

// A real calendar day as "YYYY-MM-DD". Holidays are stored and entered as Singapore calendar days.
const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date as YYYY-MM-DD")
  .refine((value) => new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value, "Not a real calendar date");

const calendarId = z.string().min(1);
const calendarName = z.string().trim().min(1).max(100);
const weekendDays = z
  .array(z.number().int().min(0).max(6))
  .min(1)
  .max(6)
  .refine((days) => new Set(days).size === days.length, "Weekend days must be unique");

export const calendarIdSchema = z.object({ calendarId });

export const listCalendarsSchema = z.object({ includeArchived: z.boolean().optional() });

export const createCalendarSchema = z.object({
  name: calendarName,
  jurisdictionCode: z.literal("SG").default("SG"),
  timeZone: z.literal("Asia/Singapore").default("Asia/Singapore"),
  weekendDays: weekendDays.default([0, 6]),
});

export const updateCalendarSchema = z.object({
  calendarId,
  name: calendarName.optional(),
  weekendDays: weekendDays.optional(),
  isActive: z.boolean().optional(),
});

export const addHolidaySchema = z.object({
  calendarId,
  date: dayKey,
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
});

export const removeHolidaySchema = z.object({ calendarId, date: dayKey });

export const importPublicHolidaysSchema = z.object({ calendarId });
