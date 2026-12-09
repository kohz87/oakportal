import { NextRequest, type NextResponse } from "next/server";
import { finishMicrosoftSignIn } from "@/server/auth/microsoft/finish-microsoft-sign-in";
import { MS_FLOW_COOKIE } from "@/server/auth/microsoft/microsoft-constants";

// Calls /auth/microsoft/callback as the browser would when Microsoft sends the person back. cookie "" sends no flow cookie.
export async function callBack(host: string, query: Record<string, string>, cookie: string): Promise<NextResponse> {
  const headers: Record<string, string> = { host };
  if (cookie) headers.cookie = MS_FLOW_COOKIE + "=" + cookie;
  return finishMicrosoftSignIn(new NextRequest("http://" + host + "/auth/microsoft/callback?" + new URLSearchParams(query).toString(), { headers }));
}
