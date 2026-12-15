"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { clsx } from "clsx";
import type { ActionState } from "@/lib/actions-util";

type Props = {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
};

/** Form wrapper that shows inline success/error feedback from a server action. */
export function ActionForm({ action, children, className, resetOnSuccess }: Props) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="mt-3 border-l-2 border-live pl-3 text-sm text-live">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-3 border-l-2 border-obsidian pl-3 text-sm">
          {state.ok}
        </p>
      )}
    </form>
  );
}

export function SubmitButton({ children, className, variant = "primary", name, value }: { children: React.ReactNode; className?: string; variant?: "primary" | "ghost" | "danger"; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={clsx(variant === "primary" ? "btn-primary" : variant === "ghost" ? "btn-ghost" : "btn-danger", className)}
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={clsx("btn-danger", className)}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
