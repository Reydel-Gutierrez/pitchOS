import { clsx } from "clsx";
import type { FormResult } from "@/lib/standings";

export function FormBadges({ form, inverse = false }: { form: FormResult[]; inverse?: boolean }) {
  return (
    <div className="flex gap-1">
      {form.map((f, i) => (
        <span
          key={i}
          title={f === "W" ? "Win" : f === "D" ? "Draw" : "Loss"}
          className={clsx(
            "grid size-5 place-items-center rounded-full text-[10px] font-medium",
            !inverse && f === "W" && "bg-obsidian text-paper",
            !inverse && f === "D" && "bg-concrete text-obsidian",
            !inverse && f === "L" && "border border-concrete text-steel",
            inverse && f === "W" && "bg-paper text-obsidian",
            inverse && f === "D" && "bg-paper/25 text-paper",
            inverse && f === "L" && "border border-paper/30 text-paper/70",
          )}
        >
          {f}
        </span>
      ))}
    </div>
  );
}
