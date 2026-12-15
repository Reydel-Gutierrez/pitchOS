import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user)
    return (
      <Link href="/login" className="text-sm font-medium hover:text-steel">
        Sign in
      </Link>
    );
  return (
    <div className="flex items-center gap-3">
      {user.role !== "fan" && (
        <Link href="/manage" className="btn-primary btn-sm">
          Manage
        </Link>
      )}
      <Link href="/account" className="grid size-9 place-items-center rounded-full bg-mist text-sm font-medium hover:bg-concrete" title={user.name}>
        {user.name.trim()[0]?.toUpperCase() ?? "?"}
      </Link>
    </div>
  );
}
