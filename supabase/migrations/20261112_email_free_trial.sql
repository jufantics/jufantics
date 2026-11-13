-- JUFANTICS: acceso por correo y una sola prueba mensual gratuita por cuenta.
-- Ejecutar una vez despues de schema.sql en el SQL Editor de Supabase.

alter table public.households
add column if not exists trial_granted_at timestamptz;

create or replace function public.jufantics_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(user_id,role,display_name)
  values(new.id,'adult',coalesce(new.raw_user_meta_data->>'display_name',''))
  on conflict(user_id) do nothing;

  insert into public.households(
    owner_user_id,plan,profile_limit,status,
    regular_price_pen,discount_pen,total_paid_pen,
    starts_at,expires_at,trial_granted_at
  )
  values(
    new.id,'monthly',1,'active',
    9.90,9.90,0,
    now(),now()+interval '1 month',now()
  )
  on conflict(owner_user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists jufantics_auth_user_created on auth.users;
create trigger jufantics_auth_user_created
after insert on auth.users
for each row execute procedure public.jufantics_new_user_profile();

-- Concede la prueba a cuentas adultas ya creadas que aun no tienen hogar.
insert into public.households(
  owner_user_id,plan,profile_limit,status,
  regular_price_pen,discount_pen,total_paid_pen,
  starts_at,expires_at,trial_granted_at
)
select
  p.user_id,'monthly',1,'active',
  9.90,9.90,0,
  now(),now()+interval '1 month',now()
from public.profiles p
where p.role='adult'
  and not exists (
    select 1 from public.households h where h.owner_user_id=p.user_id
  );

-- Activa una sola vez las cuentas adultas pendientes y sin pago previo.
update public.households h
set plan='monthly',profile_limit=1,status='active',
    regular_price_pen=9.90,discount_pen=9.90,total_paid_pen=0,
    starts_at=now(),expires_at=now()+interval '1 month',
    trial_granted_at=now(),updated_at=now()
where h.status='pending'
  and h.total_paid_pen=0
  and h.trial_granted_at is null
  and exists (
    select 1 from public.profiles p
    where p.user_id=h.owner_user_id and p.role='adult'
  );
