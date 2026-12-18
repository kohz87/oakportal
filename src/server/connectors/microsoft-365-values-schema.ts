import { z } from "zod";
import { DEFAULT_CLIENTS_FOLDER } from "@/lib/graph/graph-constants";
import { clientsFolderSegments } from "@/lib/sharepoint/clients-folder-segments";
import { newFolderNameProblem } from "@/lib/sharepoint/new-folder-name-problem";
import { secretText } from "./secret-text";
import { trimmedText } from "./trimmed-text";

export const DEFAULT_CALENDAR_NAME = "Oakportal deadlines";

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
    // Off until an admin turns it on: a site alone (for example one brought over from Oakcloud) never starts filing into client folders.
    sharePointEnabled: z.boolean().default(false),
    // The folder of the library that client folders live under, as a path ("0. ZZ Client Files", "Operations/Clients"). Blank means "Clients".
    clientsFolder: trimmedText(255)
      .default(DEFAULT_CLIENTS_FOLDER)
      .transform((value) => clientsFolderSegments(value).join("/") || DEFAULT_CLIENTS_FOLDER)
      .refine((value) => clientsFolderSegments(value).every((part) => newFolderNameProblem(part) === null), {
        error: "Enter folder names SharePoint accepts, with / between folders.",
      }),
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
    if (values.sharePointEnabled && values.siteId === "") {
      ctx.addIssue({ code: "custom", path: ["siteId"], message: "Enter the SharePoint site ID: filing signed copies to SharePoint needs it." });
    }
    if (values.mailbox === "" && MAILBOX_SWITCHES.some((key) => values[key])) {
      ctx.addIssue({ code: "custom", path: ["mailbox"], message: "Enter the shared mailbox address: a switch you turned on needs it." });
    }
  });

export type Microsoft365Values = z.output<typeof microsoft365ValuesSchema>;
