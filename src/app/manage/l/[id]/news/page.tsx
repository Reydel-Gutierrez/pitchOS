import { loadManagedLeague, leagueNews } from "@/lib/manage-data";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { EmptyState } from "@/components/SectionTitle";
import { fmtDay } from "@/lib/format";
import { createNews, deleteNews } from "../../../actions";

export default async function ManageNews({ params }: PageProps<"/manage/l/[id]/news">) {
  const { id } = await params;
  const { league } = await loadManagedLeague(id);
  const items = (await leagueNews(league.id)).reverse();
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
      <section>
        <h2 className="mb-4 text-2xl font-medium tracking-tight">Posts</h2>
        {items.length ? (
          <ul className="border-t border-obsidian">
            {items.map((n) => (
              <li key={n.id} className="flex items-start gap-4 border-b border-concrete py-4">
                <div className="flex-1">
                  <p className="text-sm text-steel">{fmtDay(n.createdAt, league.timezone)}{n.pinned ? " · Pinned" : ""}</p>
                  <p className="mt-1 font-medium">{n.title}</p>
                  <p className="mt-1 text-steel">{n.body}</p>
                </div>
                <form action={deleteNews}>
                  <input type="hidden" name="newsId" value={n.id} />
                  <button className="btn-ghost btn-sm">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No posts yet">Announcements show on the league&apos;s overview page.</EmptyState>
        )}
      </section>
      <aside>
        <ActionForm action={createNews} className="space-y-4 bg-mist p-5" resetOnSuccess>
          <h2 className="text-xl font-medium">New announcement</h2>
          <input type="hidden" name="leagueId" value={league.id} />
          <div>
            <label className="label" htmlFor="n-title">Title</label>
            <input className="input" id="n-title" name="title" required />
          </div>
          <div>
            <label className="label" htmlFor="n-body">Message</label>
            <textarea className="input min-h-32" id="n-body" name="body" required />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="pinned" className="size-4 accent-obsidian" /> Pin to the top
          </label>
          <SubmitButton>Post</SubmitButton>
        </ActionForm>
      </aside>
    </div>
  );
}
