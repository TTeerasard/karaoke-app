import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { session } from "./lib/supabase";
import Home from "./pages/Home";
import Host from "./pages/Host";
import Remote from "./pages/Remote";
import "./index.css";

function App() {
  const [ready, setReady] = useState(false), [error, setError] = useState("");
  useEffect(() => { session().then(() => setReady(true), e => setError(e.message)); }, []);
  if (!ready) return <p>{error || "Loading…"}</p>;
  return <BrowserRouter><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/host/:code" element={<Host />} />
    <Route path="/room/:code" element={<Remote />} />
  </Routes></BrowserRouter>;
}
createRoot(document.getElementById("root")!).render(<App />);
