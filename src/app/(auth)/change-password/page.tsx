import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth/read-session";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const metadata: Metadata = { title: "Change password · Oakportal" };

export default async function ChangePasswordPage() {
  const loaded = await readSession();
  if (!loaded) redirect("/login?next=" + encodeURIComponent("/change-password"));
  return <ChangePasswordForm required={loaded.user.mustChangePassword} />;
}
