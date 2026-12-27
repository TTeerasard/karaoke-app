import { useRef } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { useRoom } from "../realtime/useRoom";
import Controls from "../components/Controls";
import YouTubePlayer from "../player/YouTubePlayer";

export default function Host() {
  const { code = "" } = useParams();
  const r = useRoom(code, "Host");
  const stage = useRef<HTMLDivElement>(null);
  const url = `${import.meta.env.VITE_PUBLIC_APP_URL || location.origin}/room/${code}`;
  const now = r.queue.find(s => s.id === r.room?.current);
  return <main className="host">
    <section>
      <div ref={stage}>{r.room && <YouTubePlayer videoId={r.room.closed ? undefined : now?.video_id}
        playing={r.room.playing} volume={r.room.volume} onDone={() => now && r.act("next", { id: now.id })} />}</div>
      <h1>{now?.title ?? "Add a song to start singing"}</h1>
      <button onClick={() => stage.current?.requestFullscreen()}>Fullscreen</button>
      <button onClick={() => confirm("End the party for everyone?") && r.act("close")}>End room</button>
    </section>
    <aside>
      <div className="qr"><QRCodeSVG value={url} size={180} marginSize={2} /></div>
      <p>Room <strong>{code}</strong></p>
      <button onClick={() => navigator.clipboard.writeText(url)}>Copy link</button>
      <Controls r={r} />
    </aside>
  </main>;
}
