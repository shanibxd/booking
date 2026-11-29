begin;

-- Protect self-access changes even through direct authenticated Supabase requests.
create or replace function public.prevent_own_access_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() = old.id and (
    new.id is distinct from old.id
    or new.restaurant_id is distinct from old.restaurant_id
    or new.role is distinct from old.role
    or new.active is distinct from old.active
  ) then
    raise exception 'You cannot change your own access';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_own_access_change on public.staff_profiles;
create trigger prevent_own_access_change
before update on public.staff_profiles
for each row execute function public.prevent_own_access_change();

commit;
