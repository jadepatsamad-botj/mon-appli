-- Photos des profils : chacun ne peut plus LISTER que ses propres photos (avant, tout le monde pouvait lister le dossier).
-- Les photos restent affichées dans l'appli : le dossier « photos » est public, l'adresse d'une photo suffit.
-- Déjà lancé le 29/12/2026. Peut être relancé sans risque.
drop policy if exists "Photos visibles" on storage.objects;
drop policy if exists "Photos : lister les siennes" on storage.objects;
create policy "Photos : lister les siennes" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (auth.uid())::text);
