-- Pair finished follow-up photographs that never received a comparison.
-- Photographs with no angle pair in the order they were taken, the same way
-- a newly finished follow-up does. This covers treatments filed with no guideline.

insert into public.comparisons (treatment_id, before_photo_id, after_photo_id, created_by, alignment)
select follow_up.treatment_id,
  baseline.id,
  follow_photo.id,
  follow_up.created_by,
  jsonb_build_object('x', 0, 'y', 0, 'rotation', 0, 'scale', 1, 'aligned', false)
from public.photo_sessions as follow_up
join public.photos as follow_photo
  on follow_photo.session_id = follow_up.id
 and follow_photo.upload_status = 'uploaded'
join lateral (
  select baseline_photo.id
  from public.photos as baseline_photo
  join public.photo_sessions as baseline_session on baseline_session.id = baseline_photo.session_id
  where baseline_session.treatment_id = follow_up.treatment_id
    and baseline_session.session_type = 'baseline'
    and baseline_session.status = 'completed'
    and baseline_session.session_date <= follow_up.session_date
    and baseline_photo.upload_status = 'uploaded'
    and (
      (follow_photo.angle_id is not null and baseline_photo.angle_id = follow_photo.angle_id)
      or (
        follow_photo.angle_id is null
        and baseline_photo.angle_id is null
        and (
          (follow_photo.reference_photo_id is not null and baseline_photo.id = follow_photo.reference_photo_id)
          or (
            follow_photo.reference_photo_id is null
            and (
              select count(*)
              from public.photos as earlier
              where earlier.session_id = baseline_photo.session_id
                and earlier.upload_status = 'uploaded'
                and earlier.angle_id is null
                and (earlier.created_at, earlier.id) <= (baseline_photo.created_at, baseline_photo.id)
            ) = (
              select count(*)
              from public.photos as earlier
              where earlier.session_id = follow_photo.session_id
                and earlier.upload_status = 'uploaded'
                and earlier.angle_id is null
                and (earlier.created_at, earlier.id) <= (follow_photo.created_at, follow_photo.id)
            )
          )
        )
      )
    )
  order by (baseline_photo.id = follow_photo.reference_photo_id) desc nulls last,
    baseline_session.session_date desc,
    baseline_session.created_at desc,
    baseline_photo.created_at desc,
    baseline_photo.id desc
  limit 1
) as baseline on true
where follow_up.session_type = 'follow_up'
  and follow_up.status = 'completed'
  and not exists (
    select 1
    from public.comparisons as existing
    where existing.before_photo_id = baseline.id
      and existing.after_photo_id = follow_photo.id
  );

select private.mark_equal_angle_comparisons(null);
