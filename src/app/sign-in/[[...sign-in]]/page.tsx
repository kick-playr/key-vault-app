import React from "react";
import { ThemeSwitcher } from "../../../components/theme-switcher";
import { signInConfigured } from "../../../lib/server-secrets";
import { redirect } from "next/navigation";
export default async function SignInPage() {
  if (!(await signInConfigured())) redirect("/");
  const { SignIn } = await import("@clerk/nextjs");
  return (
    <main id="main-content" className="setup-page">
      <div className="setup-appearance">
        <ThemeSwitcher />
      </div>
      <div className="workspace-stack">
        <p className="eyebrow">KICK PLAYR / KEY VAULT</p>
        <h1>Sign in to Key Vault</h1>
        <SignIn routing="path" path="/sign-in" />
      </div>
    </main>
  );
}
