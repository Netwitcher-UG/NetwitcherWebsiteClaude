import { spHub } from "@/lib/service-pages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Approved media uploaded in the Hub. Range requests pass through, so videos can seek and start quickly. */
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[A-Za-z0-9_-]{8,80}(\.[a-z0-9]{2,5})?$/.test(file)) return new Response(null, { status: 404 });
  const range = request.headers.get("range");
  const r = await spHub(`media/${file}`, { headers: range ? { Range: range } : {}, timeout: 30_000 });
  if (!r || (!r.ok && r.status !== 416)) return new Response(null, { status: r?.status === 404 ? 404 : 502 });
  const headers = new Headers({ "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges", "etag"]) { const v = r.headers.get(h); if (v) headers.set(h, v); }
  return new Response(r.body, { status: r.status, headers });
}
