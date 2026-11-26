// What each provider's fields need: the saved non-secret settings and which secrets are set.
export interface ConnectorFieldProps {
  values: Record<string, unknown>;
  secretsSet: Record<string, boolean>;
}
