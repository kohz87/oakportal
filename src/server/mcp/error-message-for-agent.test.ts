import { describe, expect, it } from "vitest";
import { ConflictError, ValidationError } from "@/lib/errors";
import { errorMessageForAgent } from "./error-message-for-agent";

describe("errorMessageForAgent", () => {
  it("names the one wrong field with its message", () => {
    expect(errorMessageForAgent(new ValidationError("Some fields are invalid", { name: ["Enter a name."] }))).toBe("name: Enter a name.");
  });
  it("gives the count and every field's message for two or more", () => {
    const message = errorMessageForAgent(new ValidationError("Some fields are invalid", { name: ["Enter a name."], email: ["Enter a valid email address."] }));
    expect(message).toBe("2 fields need attention name: Enter a name. email: Enter a valid email address.");
  });
  it("keeps a plain validation message, other app errors, and hides unknown errors", () => {
    expect(errorMessageForAgent(new ValidationError("The master contact cannot also be merged away."))).toBe("The master contact cannot also be merged away.");
    expect(errorMessageForAgent(new ConflictError("Already done."))).toBe("Already done.");
    expect(errorMessageForAgent(new Error("connect ECONNREFUSED"))).toBe("The tool could not complete. A person can check the audit log.");
  });
});
