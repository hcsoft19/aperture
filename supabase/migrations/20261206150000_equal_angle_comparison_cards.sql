-- Mark a follow-up comparison set when the baseline and follow-up have the
-- same number of photographs and every photograph is paired. The patient
-- portal reads this mark. It does not reveal how many photographs exist.

create or replace function private.mark_equal_angle_comparisons(target_after_session uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.comparisons as comparison
  set alignment = coalesce(comparison.alignment, '{}'::jsonb) || jsonb_build_object('equalAngles', pair.equal)
  from (
    select c.id,
      (
        before_count.count = after_count.count
        and before_count.count = pair_count.count
        and before_count.count > 1
      ) as equal
    from public.comparisons c
    join public.photos bp on bp.id = c.before_photo_id
    join public.photos ap on ap.id = c.after_photo_id
    join lateral (
      select count(*)::integer as count
      from public.photos p
      where p.session_id = bp.session_id and p.upload_status = 'uploaded'
    ) before_count on true
    join lateral (
      select count(*)::integer as count
      from public.photos p
      where p.session_id = ap.session_id and p.upload_status = 'uploaded'
    ) after_count on true
    join lateral (
      select count(*)::integer as count
      from public.comparisons other
      join public.photos obp on obp.id = other.before_photo_id
      join public.photos oap on oap.id = other.after_photo_id
      where other.revoked_at is null
        and obp.session_id = bp.session_id
        and oap.session_id = ap.session_id
    ) pair_count on true
    where c.revoked_at is null
      and (target_after_session is null or ap.session_id = target_after_session)
  ) as pair
  where comparison.id = pair.id
    and coalesce(comparison.alignment->>'equalAngles', '')
      is distinct from case when pair.equal then 'true' else 'false' end;
$$;

revoke all on function private.mark_equal_angle_comparisons(uuid) from public, anon;
grant execute on function private.mark_equal_angle_comparisons(uuid) to authenticated;

create or replace function private.create_completed_session_comparisons() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.session_type<>'follow_up' or new.status<>'completed' or old.status='completed' then return new; end if;
 if auth.uid() is null then raise exception 'A signed-in professional is required'; end if;
 insert into public.comparisons(treatment_id,before_photo_id,after_photo_id,created_by,alignment)
 select new.treatment_id,b.id,a.id,auth.uid(),jsonb_build_object('x',0,'y',0,'rotation',0,'scale',1,'aligned',false)
 from public.photos a
 join lateral (
  select bp.id from public.photos bp join public.photo_sessions bs on bs.id=bp.session_id
  where bs.treatment_id=new.treatment_id and bs.session_type='baseline' and bs.status='completed'
   and bs.session_date<=new.session_date and bp.upload_status='uploaded'
   and (
     (a.angle_id is not null and bp.angle_id=a.angle_id)
     or (
       a.angle_id is null and bp.angle_id is null and (
         (a.reference_photo_id is not null and bp.id=a.reference_photo_id)
         or (
           a.reference_photo_id is null
           and (
             select count(*) from public.photos earlier
             where earlier.session_id=bp.session_id and earlier.upload_status='uploaded' and earlier.angle_id is null
               and (earlier.created_at, earlier.id) <= (bp.created_at, bp.id)
           ) = (
             select count(*) from public.photos earlier
             where earlier.session_id=a.session_id and earlier.upload_status='uploaded' and earlier.angle_id is null
               and (earlier.created_at, earlier.id) <= (a.created_at, a.id)
           )
         )
       )
     )
   )
  order by (bp.id=a.reference_photo_id) desc nulls last,bs.session_date desc,bs.created_at desc,bp.created_at desc,bp.id desc limit 1
 ) b on true
 where a.session_id=new.id and a.upload_status='uploaded'
 and not exists(select 1 from public.comparisons c where c.before_photo_id=b.id and c.after_photo_id=a.id);
 perform private.mark_equal_angle_comparisons(new.id);
 return new;
end; $$;

select private.mark_equal_angle_comparisons(null);
