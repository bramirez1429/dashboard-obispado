-- Persistir la configuración del calendario de almuerzos sin alterar las reservas.
create table public.missionary_lunch_settings (
  id smallint primary key default 1 check (id = 1),
  configuration_enabled boolean not null default false,
  companionship_count smallint not null default 2 check (companionship_count in (1, 2)),
  companionship_1_name text not null default 'Chacabuco 1' check (char_length(btrim(companionship_1_name)) between 1 and 80),
  companionship_2_name text not null default 'Chacabuco 2' check (char_length(btrim(companionship_2_name)) between 1 and 80),
  chacabuco_1_elders text not null default '' check (char_length(chacabuco_1_elders) <= 200),
  chacabuco_2_elders text not null default '' check (char_length(chacabuco_2_elders) <= 200)
);
alter table public.missionary_lunch_settings enable row level security;
revoke all on table public.missionary_lunch_settings from public, anon, authenticated;
grant select on table public.missionary_lunch_settings to anon, authenticated;
grant select, insert, update, delete on table public.missionary_lunch_settings to service_role;
create policy "Read lunch settings" on public.missionary_lunch_settings
  for select to anon, authenticated using (id = 1);

insert into public.missionary_lunch_settings (id, chacabuco_1_elders, chacabuco_2_elders)
values (
  1,
  coalesce((select left(btrim(chacabuco_1_elders), 200) from public."Missionary_lunches"
    where ward_id is null and nullif(btrim(chacabuco_1_elders), '') is not null
    order by updated_at desc, id desc limit 1), 'Élder Romero y Élder Vaklerio'),
  coalesce((select left(btrim(chacabuco_2_elders), 200) from public."Missionary_lunches"
    where ward_id is null and nullif(btrim(chacabuco_2_elders), '') is not null
    order by updated_at desc, id desc limit 1), 'Élder Castro y Élder Vance')
);

-- Aplica la configuración a nuevas asignaciones del calendario actual (sin ward_id).
-- Una reserva existente puede conservar su elección aunque ese grupo se desactive.
create function public.enforce_missionary_lunch_settings()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  config public.missionary_lunch_settings%rowtype;
begin
  if new.ward_id is not null or new.status <> 'occupied' then
    return new;
  end if;
  select * into strict config from public.missionary_lunch_settings where id = 1;
  if not config.configuration_enabled then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.status = 'occupied' and old.companionship is not distinct from new.companionship then
      if tg_when = 'BEFORE' then
        new.chacabuco_1_elders := old.chacabuco_1_elders;
        new.chacabuco_2_elders := old.chacabuco_2_elders;
      end if;
      return new;
    end if;
  end if;
  -- Validar después de la operación definitiva: un INSERT ... ON CONFLICT
  -- puede terminar siendo un UPDATE de una reserva existente.
  if tg_when = 'AFTER' then
    if new.companionship is null or new.companionship not in ('chacabuco_1','chacabuco_2','both') or
       (config.companionship_count = 1 and new.companionship <> 'chacabuco_1') then
      raise exception using errcode = '22023', message = 'Ese compañerismo no está habilitado. Actualizá la selección.';
    end if;
    return new;
  end if;
  new.chacabuco_1_elders := nullif(config.chacabuco_1_elders, '');
  new.chacabuco_2_elders := case when config.companionship_count = 2 then nullif(config.chacabuco_2_elders, '') else null end;
  return new;
end;
$$;
revoke all on function public.enforce_missionary_lunch_settings() from public, anon, authenticated;
grant execute on function public.enforce_missionary_lunch_settings() to service_role;
-- PostgreSQL solo requiere EXECUTE para el creador del trigger.
-- Se ejecuta con el rol invocador y no eleva privilegios.
create trigger apply_missionary_lunch_settings
  before insert or update of status, companionship, person_name, lunch_time
  on public."Missionary_lunches" for each row
  execute function public.enforce_missionary_lunch_settings();
create trigger validate_missionary_lunch_settings
  after insert or update of status, companionship, person_name, lunch_time
  on public."Missionary_lunches" for each row
  execute function public.enforce_missionary_lunch_settings();
