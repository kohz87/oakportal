// What each provider's fields need: the saved non-secret settings and which secrets are set.
export interface ConnectorFieldProps {
  values: Record<string, unknown>;
  secretsSet: Record<string, boolean>;
  /** The server's messages by field name (fieldErrors of the last refused save). */
  errors: Record<string, string[]>;
}
