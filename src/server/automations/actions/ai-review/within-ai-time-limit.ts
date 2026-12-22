import { AI_REVIEW_TIMEOUT_MS } from "./ai-review-constants";

// Waits for the AI call for at most the time limit, then throws. The error is not permanent, so the step is tried again later.
export async function withinAiTimeLimit<T>(call: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const error = new Error("The AI provider did not answer in time.");
      error.name = "AiReviewTimeoutError";
      reject(error);
    }, AI_REVIEW_TIMEOUT_MS);
  });
  try {
    return await Promise.race([call, limit]);
  } finally {
    clearTimeout(timer);
  }
}
