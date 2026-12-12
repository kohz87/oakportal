// Warnings before sending: text that cannot be printed. They do not block sending; the caller shows them to staff.
import { unprintableCharacters } from "@/lib/pdf-fonts/unprintable-characters";
import type { SendSnapshot } from "./find-send-problems";

// Each printed value that holds a character no font can print, named by its field and value. Pure.
export function findSendWarnings(snapshot: SendSnapshot): string[] {
  const warnings: string[] = [];
  // Names, roles and the company can also be filled into fields on the signed PDFs; the rest is printed on the certificate only.
  const check = (label: string, value: string | null | undefined, where = "the certificate") => {
    if (!value) return;
    const bad = unprintableCharacters(value);
    if (bad.length === 0) return;
    warnings.push(
      label + ' "' + value + '": these characters cannot be printed and will show as "?" on ' + where + ": " + bad.join(" "),
    );
  };
  const both = "the certificate and signed PDFs";
  check("Envelope title", snapshot.title);
  check("Company name", snapshot.companyName, both);
  for (const document of snapshot.documents) check("Document name", document.fileName);
  for (const recipient of snapshot.recipients) {
    check("Name", recipient.name, both);
    check("Role", recipient.role, both);
    check("Email", recipient.email);
  }
  return warnings;
}
