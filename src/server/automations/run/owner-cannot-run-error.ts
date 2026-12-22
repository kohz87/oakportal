import { PermissionError } from "@/lib/errors";

// The member an automation acts for is gone or no longer holds a permission the step needs. The automation is paused with this message.
export class OwnerCannotRunError extends PermissionError {}
