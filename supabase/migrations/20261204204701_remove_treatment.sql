-- Clinic staff can remove a treatment that has no saved photographs.
-- Uploaded originals stay. A treatment with a finished session cannot be deleted.

create policy treatments_delete_staff
  on public.treatments
  for delete
  to authenticated
  using ((select private.can_staff_patient(patient_id)));

create policy follow_up_reminders_delete_staff
  on public.follow_up_reminders
  for delete
  to authenticated
  using ((select private.is_org_staff(organization_id)));

grant delete on public.treatments to authenticated;
grant delete on public.follow_up_reminders to authenticated;
