import { Search } from "lucide-react";

/** Plain GET form: works without JavaScript and is shareable as a URL. */
export function SearchBox({ defaultValue = "", inverse = false }: { defaultValue?: string; inverse?: boolean }) {
  return (
    <form action="/search" className="flex w-full max-w-xl items-center gap-2" role="search">
      <label className="relative flex-1">
        <span className="sr-only">Search leagues, teams or cities</span>
        <Search className={`pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 ${inverse ? "text-obsidian/50" : "text-steel"}`} />
        <input
          name="q"
          defaultValue={defaultValue}
          placeholder="Search leagues, teams or cities"
          className={`w-full rounded-full py-3.5 pl-12 pr-4 text-base outline-none ${inverse ? "bg-paper text-obsidian placeholder:text-obsidian/50" : "bg-mist text-obsidian placeholder:text-steel focus:bg-concrete"}`}
        />
      </label>
      <button className={inverse ? "btn-inverse" : "btn-primary"}>Search</button>
    </form>
  );
}
