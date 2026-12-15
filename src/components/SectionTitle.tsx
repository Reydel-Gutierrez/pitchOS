import Link from "next/link";

export function SectionTitle({ children, href, linkLabel = "See all" }: { children: React.ReactNode; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-medium tracking-tight">{children}</h2>
      {href && (
        <Link href={href} className="shrink-0 text-base font-medium underline underline-offset-4 hover:text-steel">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="bg-mist px-6 py-12 text-center">
      <p className="text-xl font-medium">{title}</p>
      {children && <div className="mt-1 text-steel">{children}</div>}
    </div>
  );
}
