import { useState } from "react";
import { session } from "../lib/supabase";
import type { Song, useRoom } from "../realtime/useRoom";

export default function Controls({ r }: { r: ReturnType<typeof useRoom> }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("karaoke");
  const [found, setFound] = useState<Song[]>([]);
  const [msg, setMsg] = useState("");
  const { room, queue } = r;
  if (!room) return <p>{r.error || "Connecting…"}</p>;
  if (room.closed) return <p>This room has closed.</p>;

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setMsg("Searching…");
    const s = await session();
    const res = await fetch(`/api/youtube-search?room=${r.id}&q=${encodeURIComponent(`${q} ${kind}`)}`,
      { headers: { authorization: `Bearer ${s.access_token}` } });
    const data = await res.json().catch(() => ({}));
    setFound(res.ok ? data : []);
    setMsg(res.ok ? (data.length ? "" : "No songs found. Try other words.") : data.error || "Search failed.");
  }
  const add = (s: Song) => {
    if (!queue.some(x => x.video_id === s.video_id) || confirm("This song is already queued. Add it again?")) r.act("add", s);
  };
  const row = (s: Song) => <><img src={s.thumb} alt="" /><span>{s.title}<small>{s.channel}{s.requester && `, for ${s.requester}`}</small></span></>;

  return <div>
    {r.error && <p role="alert">{r.error}</p>}
    <div className="bar">
      <button onClick={() => r.act("play", { on: !room.playing })}>{room.playing ? "Pause" : "Play"}</button>
      <button disabled={!room.current} onClick={() => r.act("next", { id: room.current })}>Skip</button>
      <button onClick={() => r.act("volume", { v: room.volume - 10 })}>Vol −</button>
      <output>{room.volume}</output>
      <button onClick={() => r.act("volume", { v: room.volume + 10 })}>Vol +</button>
    </div>
    <form className="bar" onSubmit={search}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Song or artist" />
      <select value={kind} onChange={e => setKind(e.target.value)}>
        <option value="karaoke">Karaoke</option><option value="instrumental">Instrumental</option>
        <option value="official MV">Official MV</option><option value="lyrics">Lyric video</option><option value="">All videos</option>
      </select>
      <button>Search</button>
    </form>
    {msg && <p>{msg}</p>}
    <ul>{found.map(s => <li key={s.video_id}>{row(s)}<button onClick={() => add(s)}>Add</button></li>)}</ul>
    <h2>Queue</h2>
    {!queue.length && <p>No songs yet. Search to add one.</p>}
    <ul>{queue.map(s => <li key={s.id} className={s.id === room.current ? "now" : ""}>{row(s)}
      {s.id !== room.current && <><button onClick={() => r.act("up", { id: s.id })} aria-label="Move up">↑</button>
      <button onClick={() => r.act("remove", { id: s.id })}>Remove</button></>}</li>)}</ul>
  </div>;
}
