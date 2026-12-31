create table public.vayn_faces (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 photo text not null check (octet_length(photo) between 40 and 160000 and photo ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$')
);
alter table public.vayn_faces enable row level security;
revoke all on public.vayn_faces from public, anon, authenticated;
grant select, insert, update, delete on public.vayn_faces to authenticated;
create policy own_face on public.vayn_faces for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
