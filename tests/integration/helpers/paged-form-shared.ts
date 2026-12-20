import type { FormFieldType } from "@/generated/prisma/enums";

// Made-up paged public forms for the paged-form integration tests: what each test creates, for cleanup.
export const workspaces: string[] = [];
export const ips: string[] = [];

export interface Row {
  key: string;
  type?: FormFieldType;
  label?: string;
  inputType?: string;
  required?: boolean;
  readOnly?: boolean;
  condition?: unknown;
  validation?: unknown;
  options?: string[];
}

export const THREE: Row[] = [
  { key: "name", required: true },
  { key: "p2", type: "PAGE_BREAK", label: "About you" },
  { key: "email", label: "Email address" },
  { key: "p3", type: "PAGE_BREAK", label: "Money" },
  { key: "amount", required: true },
];
