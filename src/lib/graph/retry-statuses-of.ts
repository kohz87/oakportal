import { GRAPH_RETRY_STATUSES_SAFE, GRAPH_RETRY_STATUSES_UNSAFE } from "./graph-constants";

// The statuses a call is tried again on, by method. GET, PUT and DELETE give the same result when repeated; POST and PATCH may not.
export function retryStatusesOf(method: string): readonly number[] {
  return ["GET", "PUT", "DELETE"].includes(method.toUpperCase()) ? GRAPH_RETRY_STATUSES_SAFE : GRAPH_RETRY_STATUSES_UNSAFE;
}
