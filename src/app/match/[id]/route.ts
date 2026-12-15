import { NextResponse } from "next/server";
import { getMatchLocation } from "@/lib/data";

/** Old /match/<id> links redirect to the match's league page. */
export async function GET(req: Request, ctx: RouteContext<"/match/[id]">) {
  const { id } = await ctx.params;
  const loc = await getMatchLocation(id);
  return NextResponse.redirect(new URL(loc ? `/${loc.slug}/m/${id}` : "/", req.url), 308);
}
