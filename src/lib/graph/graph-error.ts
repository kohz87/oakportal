// A failed Graph call. The message is fixed text; the response body is never copied into it. code is Graph's short error
// code (for example "ErrorAccessDenied"), kept only when it looks like one. Neither field can hold a token.
export class GraphError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, message = "Microsoft Graph request failed.", code: string | null = null) {
    super(message);
    this.name = "GraphError";
    this.status = status;
    this.code = code;
  }
}
