create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  requested_role public.user_role not null check (requested_role in ('vendor', 'ambassador')),
  message text not null default '' check (char_length(message) <= 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '' check (char_length(review_note) <= 1500),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create unique index if not exists partner_applications_one_pending_per_role
  on public.partner_applications(applicant_id, requested_role) where status = 'pending';

alter table public.partner_applications enable row level security;
grant select on public.partner_applications to authenticated;
grant insert (applicant_id, requested_role, message) on public.partner_applications to authenticated;

drop policy if exists "Users and admins read partner applications" on public.partner_applications;
create policy "Users and admins read partner applications" on public.partner_applications
for select to authenticated using (applicant_id = (select auth.uid()) or (select public.current_role()) = 'admin');

drop policy if exists "Clients submit partner applications" on public.partner_applications;
create policy "Clients submit partner applications" on public.partner_applications
for insert to authenticated with check (
  applicant_id = (select auth.uid())
  and (select public.current_role()) = 'client'
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
);

create or replace function public.review_partner_application(
  target_application_id uuid,
  approve_request boolean,
  review_note_text text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application_row public.partner_applications%rowtype;
begin
  if (select public.current_role()) is distinct from 'admin'::public.user_role then
    raise exception 'Seul un administrateur peut traiter les demandes de partenariat';
  end if;

  select * into application_row
  from public.partner_applications
  where id = target_application_id and status = 'pending'
  for update;
  if not found then raise exception 'Cette demande n’est plus en attente'; end if;

  if approve_request then
    update public.profiles
    set role = application_row.requested_role, is_approved = true
    where id = application_row.applicant_id and role = 'client';
    if not found then raise exception 'Le compte client ne peut plus être promu'; end if;
  end if;

  update public.partner_applications
  set status = case when approve_request then 'approved' else 'rejected' end,
      review_note = left(coalesce(review_note_text, ''), 1500),
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = application_row.id;
end;
$$;

revoke all on function public.review_partner_application(uuid, boolean, text) from public;
grant execute on function public.review_partner_application(uuid, boolean, text) to authenticated;
