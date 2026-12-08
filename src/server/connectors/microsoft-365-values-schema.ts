import { z } from "zod";
import { secretText } from "./secret-text";
import { trimmedText } from "./trimmed-text";

export const DEFAULT_CALENDAR_NAME = "Oakportal deadlines";

// The tenant as Microsoft puts it in an id_token (iss and tid are the GUID), which sign-in compares with.
const TENANT_GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Switches that read or write the shared mailbox, so they cannot be saved without one.
const MAILBOX_SWITCHES = ["sendMail", "syncMail", "calendarEnabled"] as const;

// The Microsoft 365 connector's settings (stored type SHAREPOINT). The app registration comes first; the SharePoint site, the shared mailbox
// and the four feature switches are each optional, and every switch starts off. Values saved before the mailbox settings existed still
// parse: the new fields fall back to their defaults.
export const microsoft365ValuesSchema = z
  .object({
    tenantId: trimmedText(100).min(1, { error: "Enter the Microsoft Entra tenant ID." }),
    clientId: trimmedText(100).min(1, { error: "Enter the app client ID." }),
    clientSecret: secretText,
    siteId: trimmedText(500).default(""),
    driveId: trimmedText(500).default(""),
    mailbox: trimmedText(254)
      .default("")
      .refine((value) => value === "" || z.email().safeParse(value).success, { error: "Enter the shared mailbox as an email address." })
      .transform((value) => value.toLowerCase()),
    sendMail: z.boolean().default(false),
    syncMail: z.boolean().default(false),
    calendarEnabled: z.boolean().default(false),
    signInEnabled: z.boolean().default(false),
    lookbackDays: z.coerce.number().int({ error: "Enter a whole number of days." }).min(1, { error: "Enter 1 to 365 days." }).max(365, { error: "Enter 1 to 365 days." }).default(30),
    calendarName: trimmedText(255).default(DEFAULT_CALENDAR_NAME).transform((value) => value || DEFAULT_CALENDAR_NAME),
  })
  .superRefine((values, ctx) => {
    if (values.signInEnabled && !TENANT_GUID.test(values.tenantId)) {
      ctx.addIssue({ code: "custom", path: ["tenantId"], message: "Sign-in needs the tenant ID as a GUID (like 00000000-0000-0000-0000-000000000000), not a domain name." });
    }
    if (values.mailbox === "" && MAILBOX_SWITCHES.some((key) => values[key])) {
      ctx.addIssue({ code: "custom", path: ["mailbox"], message: "Enter the shared mailbox address: a switch you turned on needs it." });
    }
  });

export type Microsoft365Values = z.output<typeof microsoft365ValuesSchema>;
