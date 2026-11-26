import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { safeNextPath } from "@/lib/surface/path-rules";
import { LoginForm } from "./LoginForm";

type LoginSearch = { next?: string; reset?: string };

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
      <LoginForm next={safeNextPath(params.next)} />
    </AuthCard>
  );
}
