"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { Camera } from "lucide-react";

function Picker({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        name="photo"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label={label}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      />
      <button type="button" onClick={() => ref.current?.click()} disabled={pending} className="grid size-9 place-items-center rounded-full hover:bg-mist disabled:opacity-40" aria-label={label} title={label}>
        <Camera className="size-4" />
      </button>
    </>
  );
}

/** One-tap photo upload: pick a file and it submits straight away. */
export function PhotoUpload({ action, playerId, label }: { action: (fd: FormData) => Promise<void>; playerId: string; label: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="playerId" value={playerId} />
      <Picker label={label} />
    </form>
  );
}
