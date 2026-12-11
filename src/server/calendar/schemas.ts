import { z } from "zod";
import { dayKeyOf } from "@/lib/validation/day-key-of";

// A real calendar day as "YYYY-MM-DD" (blank and impossible days get their own plain message, and never throw). Holidays are stored and entered as Singapore calendar days.
const dayKey = dayKeyOf("date");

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

export const previewWeekendDaysSchema = z.object({ calendarId, weekendDays });

export const addHolidaySchema = z.object({
  calendarId,
  date: dayKey,
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
});

export const removeHolidaySchema = z.object({ calendarId, date: dayKey });

export const importPublicHolidaysSchema = z.object({ calendarId });
