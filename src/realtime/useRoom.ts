import { useCallback, useEffect, useState } from "react";
import { db, rpc } from "../lib/supabase";
export type Song = { id: string; video_id: string; title: string; channel: string; thumb: string; requester?: string };
export type Room = { id: string; current: string | null; playing: boolean; volume: number; closed: boolean };

export function useRoom(code: string, name: string) {
  const [id, setId] = useState("");
  const [room, setRoom] = useState<Room>();
  const [queue, setQueue] = useState<Song[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!id) return;
    const [r, q] = await Promise.all([
      db.from("rooms").select().eq("id", id).single(),
      db.from("queue_items").select().eq("room_id", id).order("pos"),
    ]);
    if (r.data) setRoom(r.data);
    if (q.data) setQueue(q.data);
  }, [id]);
  useEffect(() => {
    if (name) rpc("join_room", { p_code: code, p_name: name }).then(setId, e => setError(e.message));
  }, [code, name]);
  useEffect(() => {
    if (!id) return;
    const ch = db.channel(id)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${id}` }, load)
      .subscribe(s => { if (s === "SUBSCRIBED") load(); });
    const wake = () => load();
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => { db.removeChannel(ch); window.removeEventListener("online", wake); document.removeEventListener("visibilitychange", wake); };
  }, [id, load]);
  const act = (p_type: string, p: object = {}) =>
    rpc("act", { p_room: id, p_type, p }).then(load, e => setError(e.message));
  return { id, room, queue, error, act };
}
