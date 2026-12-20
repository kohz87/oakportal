import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeVaultUser } from "./make-vault-user";

const ALL_FORMS: [string, PermissionAction][] = [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["forms", "DELETE"]];

// A workspace with one staff member (all forms permissions unless given), a made-up published form with a name, a company, an email question
// and a file question, and a helper to add responses to it. Nothing here is real data.
export async function makeResponseFixture(label: string, grants: [string, PermissionAction][] = ALL_FORMS) {
  const staff = await makeVaultUser(label, grants);
  const slug = "ux-" + label + "-" + Math.random().toString(36).slice(2, 8);
  const form = await db.form.create({
    data: { workspaceId: staff.workspaceId, title: "ZZ Harbourline onboarding", slug, publicId: slug, status: "PUBLISHED", settings: {} },
  });
  const field = (key: string, label: string, position: number, extra: Record<string, unknown> = {}) =>
    db.formField.create({ data: { workspaceId: staff.workspaceId, formId: form.id, type: "SHORT_TEXT", key, label, position, ...extra } as never });
  await field("name", "Your name", 0);
  await field("company", "Company", 1, { options: { mapTo: "company.name" } });
  await field("email", "Email address", 2);
  await field("passport", "Passport scan", 3, { type: "FILE_UPLOAD" });
  return {
    staff,
    formId: form.id,
    slug,
    workspaceId: staff.workspaceId,
    // A response to the form.
    addResponse: (extra: Record<string, unknown> = {}) =>
      db.formSubmission.create({ data: { workspaceId: staff.workspaceId, formId: form.id, answers: {}, respondentName: "Mei Ling Tan", ...extra } as never }),
  };
}
