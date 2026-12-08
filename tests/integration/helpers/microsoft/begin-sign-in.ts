import { NextRequest, type NextResponse } from "next/server";
import { MS_FLOW_COOKIE } from "@/server/auth/microsoft/microsoft-constants";
import { startMicrosoftSignIn } from "@/server/auth/microsoft/start-microsoft-sign-in";

export type BegunSignIn = { response: NextResponse; location: URL | null; state: string; nonce: string; cookie: string };

// Calls /auth/microsoft/start as a browser on `host` would and returns what the person is sent to and the flow cookie.
export async function beginSignIn(host: string, next?: string): Promise<BegunSignIn> {
  const query = next ? "?next=" + encodeURIComponent(next) : "";
  const response = await startMicrosoftSignIn(new NextRequest("http://" + host + "/auth/microsoft/start" + query, { headers: { host } }));
  const location = response.headers.get("location");
  const url = location ? new URL(location) : null;
  const cookie = response.cookies.get(MS_FLOW_COOKIE)?.value ?? "";
  return { response, location: url, state: url?.searchParams.get("state") ?? "", nonce: url?.searchParams.get("nonce") ?? "", cookie };
}
