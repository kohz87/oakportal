import type { Metadata } from "next";
import { headers } from "next/headers";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { readSignInMailOn } from "@/lib/mail/read-sign-in-mail-on";
import { safeNextPath } from "@/lib/surface/path-rules";
import { MS_MESSAGES, MS_START_PATH } from "@/server/auth/microsoft/microsoft-constants";
import { microsoftSignInAvailable } from "@/server/auth/microsoft/microsoft-sign-in-available";
import { LoginForm } from "./LoginForm";

type LoginSearch = { next?: string; reset?: string; expired?: string; access?: string; ms?: string };

export const metadata: Metadata = { title: "Sign in · Oakportal" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<LoginSearch> }) {
  const params = await searchParams;
  const mailOn = await readSignInMailOn();
  const microsoftOn = await microsoftSignInAvailable(await headers());
  const next = safeNextPath(params.next);
  const microsoftMessage = params.ms && Object.hasOwn(MS_MESSAGES, params.ms) ? MS_MESSAGES[params.ms as keyof typeof MS_MESSAGES] : null;
  return (
    <AuthCard
      title="Sign in"
      subtitle="Use your work email"
      foot={
        mailOn
          ? "Forgot your password? Use the link above. If that does not work, ask an admin to reset it."
          : "Email is not switched on here, so a reset link is not sent. Ask an admin to reset your password."
      }
    >
      {params.reset === "done" ? (
        <AuthNotice tone="ok" title="Password updated" text="Sign in with your new password." />
      ) : null}
      {params.expired === "1" ? (
        <AuthNotice tone="bad" title="You were signed out" text="Your session ended. Sign in again to continue." />
      ) : null}
      {params.access === "1" ? (
        <AuthNotice tone="bad" title="You no longer have access to that workspace" text="Sign in again to open one you can use." />
      ) : null}
      {microsoftMessage ? <AuthNotice tone="bad" title={microsoftMessage} /> : null}
      <LoginForm next={next} mailOn={mailOn} />
      {microsoftOn ? (
        // A plain link, not next/link: the start route answers with a redirect to another site, which a client-side navigation cannot follow.
        <a href={MS_START_PATH + "?next=" + encodeURIComponent(next)} className={buttonClasses({ variant: "default", size: "md" })}>
          Sign in with Microsoft
        </a>
      ) : null}
    </AuthCard>
  );
}
