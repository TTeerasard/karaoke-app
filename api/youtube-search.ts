const cache = new Map<string, unknown>();
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
export default async function handler(req: any, res: any) {
  const q = String(req.query.q ?? "").trim().slice(0, 100);
  const room = String(req.query.room ?? "");
  // only room members may spend quota
  const ok = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/is_member`, {
    method: "POST",
    headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY!, authorization: String(req.headers.authorization), "content-type": "application/json" },
    body: JSON.stringify({ r: room }),
  }).then(r => r.json()).catch(() => false);
  if (ok !== true) return res.status(403).json({ error: "Join the room first" });
  if (!q) return res.json([]);
  if (cache.has(q)) return res.json(cache.get(q));
  const p = new URLSearchParams({ part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "20", q, key: process.env.YOUTUBE_API_KEY! });
  const r = await fetch("https://www.googleapis.com/youtube/v3/search?" + p);
  if (!r.ok) return res.status(502).json({ error: "YouTube search failed. The daily limit may be used up." });
  const out = (await r.json()).items.map((i: any) => ({
    video_id: i.id.videoId, title: decode(i.snippet.title), channel: i.snippet.channelTitle, thumb: i.snippet.thumbnails.default.url,
  }));
  cache.set(q, out);
  res.json(out);
}
