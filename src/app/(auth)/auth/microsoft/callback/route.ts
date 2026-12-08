import type { NextRequest } from "next/server";
import { finishMicrosoftSignIn } from "@/server/auth/microsoft/finish-microsoft-sign-in";

// Staff surface only: the middleware answers 404 for this path on the public surface.
export async function GET(request: NextRequest): Promise<Response> {
  return finishMicrosoftSignIn(request);
}
