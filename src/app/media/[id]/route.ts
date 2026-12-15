import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** Serves uploaded league images. Asset ids are never reused, so responses can be cached forever. */
export async function GET(_req: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  const a = await db.query.assets.findFirst({ where: eq(schema.assets.id, id) });
  if (!a) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(a.data), {
    headers: {
      "Content-Type": a.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
