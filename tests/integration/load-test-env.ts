// Import this first in every integration test. It points DATABASE_URL at the test database
// before any module that opens a Prisma client is loaded. It never falls back to the main database.
import "dotenv/config";

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) {
  throw new Error("TEST_DATABASE_URL is not set. Integration tests refuse to run on DATABASE_URL.");
}
process.env.DATABASE_URL = testUrl;
process.env.SESSION_SECRET ??= "test-only-session-secret-0123456789abcdef";
process.env.APP_URL ??= "http://localhost:3100";

export {};
