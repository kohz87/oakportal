import type { NextRequest } from "next/server";
import { startMicrosoftSignIn } from "@/server/auth/microsoft/start-microsoft-sign-in";

// Staff surface only: the middleware answers 404 for this path on the public surface.
export async function GET(request: NextRequest): Promise<Response> {
  return startMicrosoftSignIn(request);
}
