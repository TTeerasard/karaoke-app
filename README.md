# Karaoke (Phase 1)
1. Supabase: create a project, enable Authentication > Sign In > Anonymous, run supabase/migrations/001_init.sql in the SQL editor.
2. Google Cloud: enable YouTube Data API v3 and create an API key.
3. Push this folder to GitHub and import it in Vercel (Vite preset).
4. Add the variables from .env.example in Vercel. Set VITE_PUBLIC_APP_URL to your production URL, then redeploy.

Local: `npm install`, copy .env.example to .env.local, then `npx vercel dev` (plain `npm run dev` has no search API).
The 10-phone limit counts each browser that has joined the room. A new room resets it.
