import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { signup } from "../login/actions";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <AuthShell title="Create an account" subtitle="Optional. Pick your team and we'll put it front and center.">
      <ActionForm action={signup} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input className="input" id="name" name="name" autoComplete="name" required />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <SubmitButton className="w-full">Create account</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm text-steel">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-obsidian underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
