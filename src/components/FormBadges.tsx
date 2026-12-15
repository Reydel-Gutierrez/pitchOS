import { clsx } from "clsx";
import type { FormResult } from "@/lib/standings";

export function FormBadges({ form }: { form: FormResult[] }) {
  return (
    <div className="flex gap-1">
      {form.map((f, i) => (
        <span
          key={i}
          title={f === "W" ? "Win" : f === "D" ? "Draw" : "Loss"}
          className={clsx(
            "grid size-5 place-items-center rounded-full text-[10px] font-medium",
            f === "W" && "bg-obsidian text-paper",
            f === "D" && "bg-concrete text-obsidian",
            f === "L" && "border border-concrete text-steel",
          )}
        >
          {f}
        </span>
      ))}
    </div>
  );
}
