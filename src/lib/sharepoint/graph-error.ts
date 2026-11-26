// A failed Graph call. The message is fixed text; the response body is never copied into it.
export class GraphError extends Error {
  readonly status: number;

  constructor(status: number, message = "Microsoft Graph request failed.") {
    super(message);
    this.name = "GraphError";
    this.status = status;
  }
}
