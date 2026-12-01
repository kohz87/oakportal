import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { safeNextPath } from "@/lib/surface/path-rules";
import { LoginForm } from "./LoginForm";

type LoginSearch = { next?: string; reset?: string; expired?: string; access?: string };

export const metadata: Metadata = { title: "Sign in · Oakportal" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<LoginSearch> }) {
  const params = await searchParams;
  return (
    <AuthCard
      title="Sign in"
      subtitle="Use your Oaktree work email"
      foot="Trouble signing in? Ask an admin to reset your password."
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
      <LoginForm next={safeNextPath(params.next)} />
    </AuthCard>
  );
}
