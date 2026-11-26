// What one connection test found. The message is fixed text; it never carries a secret, a raw error or a response body.
export interface ConnectorTestOutcome {
  ok: boolean;
  message: string;
}
