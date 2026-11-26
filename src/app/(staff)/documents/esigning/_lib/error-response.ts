import { AppError } from "@/lib/errors";

// Plain-text failure for a file route. Messages are short and never show internal detail.
export function errorResponse(err: unknown): Response {
  const headers = { "Content-Type": "text/plain; charset=utf-8" };
  if (err instanceof AppError) {
    const text = err.httpStatus === 404 ? "File not found." : err.httpStatus === 403 ? "You do not have access to this file." : "This file could not be opened.";
    return new Response(text, { status: err.httpStatus, headers });
  }
  return new Response("This file could not be opened.", { status: 500, headers });
}
