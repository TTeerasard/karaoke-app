import { createClient } from "@supabase/supabase-js";
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
/** Invisible anonymous session, so guests never log in. */
export async function session() {
  let { data } = await db.auth.getSession();
  if (data.session) return data.session;
  const r = await db.auth.signInAnonymously();
  if (r.error) throw r.error;
  return r.data.session!;
}
export async function rpc(fn: string, args?: object) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw error;
  return data;
}
