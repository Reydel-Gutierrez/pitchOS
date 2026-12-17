import { Crest, PitchLines } from "./Logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-[calc(100dvh-64px)] md:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-obsidian text-paper md:block">
        <PitchLines className="absolute inset-0 h-full w-full text-paper/[0.08]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Crest onDark className="size-36" />
          <p className="display text-[76px]">Every match.<br />Every goal.</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-medium tracking-tight">{title}</h1>
          <p className="mt-2 text-steel">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
