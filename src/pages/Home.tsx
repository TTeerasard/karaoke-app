import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { rpc, session } from "../lib/supabase";

export default function Home() {
  const go = useNavigate();
  const [code, setCode] = useState(""), [error, setError] = useState("");
  return <main>
    <h1>Karaoke night</h1>
    <button onClick={() => session().then(() => rpc("create_room")).then(c => go(`/host/${c}`), e => setError(e.message))}>Create room on this computer</button>
    <form className="bar" onSubmit={e => { e.preventDefault(); if (code.trim()) go(`/room/${code.trim().toUpperCase()}`); }}>
      <input value={code} onChange={e => setCode(e.target.value)} placeholder="Room code" /><button>Join as remote</button>
    </form>
    {error && <p role="alert">{error}</p>}
  </main>;
}
