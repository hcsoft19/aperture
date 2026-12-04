-- Clinic-owned photography guidelines. Shared protocols stay organization_id null.

alter table public.photography_protocols
  add column organization_id uuid references public.organizations (id),
  add column archived_at timestamptz,
  add column created_by uuid references public.profiles (id),
  add column updated_at timestamptz not null default now();

create index photography_protocols_organization_id_idx
  on public.photography_protocols (organization_id)
  where organization_id is not null;

alter table public.photography_angles
  add column required boolean not null default true,
  add column pose text not null default 'front';

alter table public.photography_angles
  add constraint photography_angles_pose_check
  check (pose in ('front', 'left_45', 'right_45', 'left_90', 'right_90', 'open'));

update public.photography_angles as angle
set pose = angle.code
where angle.code in ('front', 'left_45', 'right_45', 'left_90', 'right_90');

update public.photography_angles as angle
set pose = 'open'
from public.photography_protocols as protocol
where angle.protocol_id = protocol.id
  and protocol.code = 'BODY_STANDARD';

alter table public.treatments
  alter column protocol_code drop not null;

alter table public.treatment_templates
  alter column protocol_code drop not null;

alter table public.photo_sessions
  alter column protocol_id drop not null;

alter table public.photos
  alter column angle_id drop not null;

create or replace function private.guard_photo_relationships()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  session_protocol uuid;
  angle_protocol uuid;
  patient_org uuid;
  path_org text;
  reference_angle uuid;
begin
  select session.protocol_id, private.patient_organization_id(private.session_patient_id(session.id))
  into session_protocol, patient_org
  from public.photo_sessions as session
  where session.id = new.session_id;

  if new.angle_id is null then
    if session_protocol is not null then
      raise exception 'Choose a step from this guideline';
    end if;
  else
    select angle.protocol_id
    into angle_protocol
    from public.photography_angles as angle
    where angle.id = new.angle_id;

    if session_protocol is null or angle_protocol is distinct from session_protocol then
      raise exception 'The photograph angle does not belong to the session protocol';
    end if;
  end if;

  path_org := split_part(new.storage_path, '/', 1);

  if path_org::uuid is distinct from patient_org then
    raise exception 'The photograph must be stored in its clinic folder';
  end if;

  if new.reference_photo_id is not null then
    select photo.angle_id
    into reference_angle
    from public.photos as photo
    where photo.id = new.reference_photo_id;

    if reference_angle is null or reference_angle is distinct from new.angle_id then
      raise exception 'The reference photograph must use the same angle';
    end if;
  end if;

  return new;
end;
$$;

drop policy protocols_select on public.photography_protocols;
drop policy angles_select on public.photography_angles;

create policy protocols_select
  on public.photography_protocols
  for select
  to authenticated
  using (
    organization_id is null
    or (select private.is_org_staff(organization_id))
  );

create policy protocols_insert_admin
  on public.photography_protocols
  for insert
  to authenticated
  with check (
    organization_id is not null
    and created_by = (select auth.uid())
    and (select private.is_org_admin(organization_id))
  );

create policy protocols_update_admin
  on public.photography_protocols
  for update
  to authenticated
  using (
    organization_id is not null
    and (select private.is_org_admin(organization_id))
  )
  with check (
    organization_id is not null
    and (select private.is_org_admin(organization_id))
  );

create policy protocols_delete_admin
  on public.photography_protocols
  for delete
  to authenticated
  using (
    organization_id is not null
    and (select private.is_org_admin(organization_id))
  );

create policy angles_select
  on public.photography_angles
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.photography_protocols as protocol
      where protocol.id = photography_angles.protocol_id
        and (
          protocol.organization_id is null
          or (select private.is_org_staff(protocol.organization_id))
          or exists (
            select 1
            from public.photos as photo
            join public.photo_sessions as session on session.id = photo.session_id
            where photo.angle_id = photography_angles.id
              and session.released_to_patient
              and (select private.is_patient_self(private.session_patient_id(session.id)))
          )
        )
    )
  );

create policy angles_insert_admin
  on public.photography_angles
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.photography_protocols as protocol
      where protocol.id = protocol_id
        and protocol.organization_id is not null
        and (select private.is_org_admin(protocol.organization_id))
    )
  );

create policy angles_update_admin
  on public.photography_angles
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.photography_protocols as protocol
      where protocol.id = photography_angles.protocol_id
        and protocol.organization_id is not null
        and (select private.is_org_admin(protocol.organization_id))
    )
  )
  with check (
    exists (
      select 1
      from public.photography_protocols as protocol
      where protocol.id = protocol_id
        and protocol.organization_id is not null
        and (select private.is_org_admin(protocol.organization_id))
    )
  );

create policy angles_delete_admin
  on public.photography_angles
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.photography_protocols as protocol
      where protocol.id = photography_angles.protocol_id
        and protocol.organization_id is not null
        and (select private.is_org_admin(protocol.organization_id))
    )
  );

grant insert, update, delete on public.photography_protocols to authenticated;
grant insert, update, delete on public.photography_angles to authenticated;
