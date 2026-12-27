import { useEffect, useRef, useState } from "react";
declare global { interface Window { YT: any; onYouTubeIframeAPIReady: () => void } }
type Props = { videoId?: string; playing: boolean; volume: number; onDone: () => void };

export default function YouTubePlayer({ videoId, playing, volume, onDone }: Props) {
  const box = useRef<HTMLDivElement>(null), player = useRef<any>(null), done = useRef(onDone);
  done.current = onDone;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const make = () => {
      player.current = new window.YT.Player(box.current!.appendChild(document.createElement("div")), {
        width: "100%", height: "100%",
        events: {
          onReady: () => setReady(true),
          onStateChange: (e: any) => e.data === 0 && done.current(),
          onError: () => { setError("That video can't be played here. Skipping…"); setTimeout(() => done.current(), 3000); },
        },
      });
    };
    if (window.YT?.Player) make();
    else {
      window.onYouTubeIframeAPIReady = make;
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.body.append(s);
    }
    return () => player.current?.destroy();
  }, []);
  useEffect(() => {
    if (!ready) return;
    setError("");
    videoId ? player.current.loadVideoById(videoId) : player.current.stopVideo();
  }, [ready, videoId]);
  useEffect(() => {
    if (!ready || !videoId) return;
    playing ? player.current.playVideo() : player.current.pauseVideo();
  }, [ready, playing, videoId]);
  useEffect(() => { if (ready) player.current.setVolume(volume); }, [ready, volume]);
  return <><div className="video" ref={box} />{error && <p role="alert">{error}</p>}</>;
}
