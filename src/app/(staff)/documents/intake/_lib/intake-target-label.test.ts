import { describe, expect, it } from "vitest";
import { BACKUP_START_KEY, DELETE_REASON_KEY, DELETE_RECORD_KEY } from "@/server/intake/appliers/agency-field-keys";
import { intakeTargetLabel } from "./intake-target-label";

const item = (fieldKeys: string[], resource = "bin") => ({ resource, contactName: null, fields: fieldKeys.map((fieldKey) => ({ fieldKey })) });

describe("intakeTargetLabel", () => {
  it("calls any delete field a move to the recycle bin", () => {
    expect(intakeTargetLabel(item([DELETE_RECORD_KEY]))).toBe("Move to recycle bin");
    expect(intakeTargetLabel(item([DELETE_REASON_KEY, DELETE_RECORD_KEY]))).toBe("Move to recycle bin");
  });

  it("labels the onboarding proposals by their own prefixes", () => {
    expect(intakeTargetLabel(item(["newCompany.name"], "companies"))).toBe("New company");
    expect(intakeTargetLabel(item(["service.add"], "services"))).toBe("New service");
    expect(intakeTargetLabel(item(["envelope.send"], "esigning"))).toBe("Send for signing");
    expect(intakeTargetLabel(item([], "services"))).toBe("Client service");
    expect(intakeTargetLabel(item([], "esigning"))).toBe("E-signing envelope");
  });

  it("keeps the existing labels", () => {
    expect(intakeTargetLabel(item(["contact.name"]))).toBe("New contact");
    expect(intakeTargetLabel(item(["company.name"]))).toBe("Company profile");
    expect(intakeTargetLabel(item(["contact.name", "company.name"]))).toBe("Contact and company");
  });

  it("falls back to the resource label for the new proposal kinds", () => {
    expect(intakeTargetLabel(item(["billing.quantity"], "billing"))).toBe("Billing occurrence");
    expect(intakeTargetLabel(item(["member.role"], "users"))).toBe("Team member");
    expect(intakeTargetLabel(item(["setting.workspace.name"], "workspace"))).toBe("Workspace settings");
    expect(intakeTargetLabel(item([], "partials"))).toBe("Section");
    expect(intakeTargetLabel(item([BACKUP_START_KEY], "backup"))).toBe("Backup");
  });
});
