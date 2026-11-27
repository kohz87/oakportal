// Shapes shared by the first-admin setup. Types only.
export interface FirstAdminRequest {
  workspaceName: string;
  workspaceSlug: string;
  email: string;
  name: string;
  allowExisting: boolean;
}

export interface ParsedSetupArgs {
  generatePassword: boolean;
  withStarterSet: boolean;
  request: FirstAdminRequest;
}

export interface AdminPassword {
  password: string;
  generated: boolean;
}

export interface FirstAdminResult {
  workspaceId: string;
  workspaceSlug: string;
  workspaceCreated: boolean;
  userId: string;
  userCreated: boolean;
  membershipCreated: boolean;
  mustChangePassword: boolean;
  generatedPassword: string | null;
  nothingChanged: boolean;
}

export interface IdentityCounts {
  users: number;
  workspaces: number;
}
