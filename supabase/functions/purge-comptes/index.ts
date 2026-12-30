// Jade : efface pour de bon les comptes dont la suppression a été demandée il y a plus de 30 jours.
// Appelée chaque nuit par pg_cron (voir sql/suppression-differee.sql).
// Sans danger si quelqu'un l'appelle : elle ne touche qu'aux comptes dont le délai de 30 jours est écoulé.
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async () => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const limit = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: rows, error } = await sb.from("profiles").select("id")
    .not("deletion_requested_at", "is", null).lt("deletion_requested_at", limit).limit(50);
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

  const done: string[] = [];
  for (const r of rows ?? []) {
    const uid = r.id as string;
    // Photos du profil et selfie de vérification : dossier « uid/ »
    for (const bucket of ["photos", "verifications"]) {
      const { data: files } = await sb.storage.from(bucket).list(uid, { limit: 1000 });
      if (files?.length) await sb.storage.from(bucket).remove(files.map((f) => `${uid}/${f.name}`));
    }
    // Photos envoyées dans les discussions : « uid/destinataire/fichier »
    const { data: dirs } = await sb.storage.from("chat-photos").list(uid, { limit: 1000 });
    for (const d of dirs ?? []) {
      const sub = `${uid}/${d.name}`;
      const { data: files } = await sb.storage.from("chat-photos").list(sub, { limit: 1000 });
      if (files?.length) await sb.storage.from("chat-photos").remove(files.map((f) => `${sub}/${f.name}`));
    }
    // Le compte lui-même (le profil, les messages… suivent)
    const { error: e } = await sb.auth.admin.deleteUser(uid);
    if (!e) done.push(uid);
  }
  return new Response(JSON.stringify({ purged: done.length }), { headers: { "Content-Type": "application/json" } });
});
