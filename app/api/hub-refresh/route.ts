import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { SLUG, SP_LIST_TAG, spTag } from "@/lib/service-pages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The Hub calls this after a page, price or rule changed, so visitors see it at once instead of within five minutes. */
export async function POST(request: Request) {
  const token = process.env.HUB_WEBSITE_TOKEN;
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const want = Buffer.from(token ?? "");
  if (!token || given.length !== want.length || !timingSafeEqual(given, want)) return Response.json({ ok: false }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { slug?: unknown } | null;
  revalidateTag(SP_LIST_TAG);
  if (typeof body?.slug === "string" && SLUG.test(body.slug)) revalidateTag(spTag(body.slug));
  return Response.json({ ok: true });
}
