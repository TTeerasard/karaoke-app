import { useState } from "react";
import { useParams } from "react-router-dom";
import { useRoom } from "../realtime/useRoom";
import Controls from "../components/Controls";

export default function Remote() {
  const { code = "" } = useParams();
  const [name, setName] = useState(localStorage.name ?? "");
  const [draft, setDraft] = useState("");
  const r = useRoom(code, name);
  if (!name) return <form className="bar" onSubmit={e => { e.preventDefault(); if (draft.trim()) setName(localStorage.name = draft.trim()); }}>
    <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Your name" /><button>Join room</button></form>;
  return <main><Controls r={r} /></main>;
}
