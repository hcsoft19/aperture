-- Local synthetic clinics only. Do not apply this file to a project that stores real patients.
-- Every password is local-demo-password. These accounts are not credentials for a hosted project.
-- Sign in as ada.clinic@example.com (Maison Lume), rafael.nunes@example.com (Nunes Dental Studio),
-- or elena.vale@example.com (Vale Institute). Patient portals: blake.patient@example.com,
-- sofia.almeida@example.com, clara.vidal@example.com.
-- Photographs are fictional studio portraits. Load the files with: node scripts/load-investor-media.mjs
-- Other Clinic and Quinn Isolated stay outside every demonstration membership.

do $$
declare
  person record;
begin
  for person in
    select *
    from (
      values
        ('11111111-1111-4111-8111-111111111111'::uuid, 'ada.clinic@example.com', 'Ada Moreau'),
        ('11111111-1111-4111-8111-111111111112'::uuid, 'marina.costa@example.com', 'Marina Costa'),
        ('22222222-2222-4222-8222-222222222222'::uuid, 'blake.patient@example.com', 'Blake Ellison'),
        ('d0000000-0000-4000-8000-0000000000d2'::uuid, 'rafael.nunes@example.com', 'Rafael Nunes'),
        ('d0000000-0000-4000-8000-0000000000d3'::uuid, 'lucia.pires@example.com', 'Lucia Pires'),
        ('d0000000-0000-4000-8000-0000000000d4'::uuid, 'sofia.almeida@example.com', 'Sofia Almeida'),
        ('e0000000-0000-4000-8000-0000000000e2'::uuid, 'elena.vale@example.com', 'Elena Vale'),
        ('e0000000-0000-4000-8000-0000000000e3'::uuid, 'mateo.alves@example.com', 'Mateo Alves'),
        ('e0000000-0000-4000-8000-0000000000e4'::uuid, 'clara.vidal@example.com', 'Clara Vidal')
    ) as people (id, email, full_name)
  loop
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      email_change_token_current,
      reauthentication_token,
      is_sso_user,
      is_anonymous
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      person.id,
      'authenticated',
      'authenticated',
      person.email,
      extensions.crypt('local-demo-password', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      '',
      '',
      '',
      false,
      false
    );

    insert into auth.identities (
      provider_id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      person.id::text,
      person.id,
      jsonb_build_object('sub', person.id::text, 'email', person.email),
      'email',
      now(),
      now(),
      now()
    );

    update public.profiles
    set full_name = person.full_name
    where id = person.id;
  end loop;
end $$;

insert into public.organizations (id, name, created_by)
values
  ('33333333-3333-4333-8333-333333333333', 'Maison Lume', '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', 'Nunes Dental Studio', 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'Vale Institute', 'e0000000-0000-4000-8000-0000000000e2'),
  ('55555555-5555-4555-8555-555555555555', 'Other Clinic', '11111111-1111-4111-8111-111111111111');

insert into public.organization_members (organization_id, profile_id, role)
values
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'clinic_admin'),
  ('33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111112', 'professional'),
  ('d0000000-0000-4000-8000-0000000000d1', 'd0000000-0000-4000-8000-0000000000d2', 'clinic_admin'),
  ('d0000000-0000-4000-8000-0000000000d1', 'd0000000-0000-4000-8000-0000000000d3', 'professional'),
  ('e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-0000000000e2', 'clinic_admin'),
  ('e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-0000000000e3', 'professional');

insert into public.patients (
  id,
  organization_id,
  first_name,
  last_name,
  date_of_birth,
  contact_email,
  phone,
  gender
)
values
  ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 'Blake', 'Ellison', '1992-03-18', 'blake.ellison@example.com', '+55 11 98888 2101', 'female'),
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333333', 'Ines', 'Calderon', '1986-11-02', 'ines.calderon@example.com', '+55 11 98888 2102', 'female'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333333', 'Noah', 'Park', '1995-07-21', 'noah.park@example.com', '+55 11 98888 2103', 'male'),
  ('d0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-0000000000d1', 'Sofia', 'Almeida', '1998-01-09', 'sofia.almeida@example.com', '+55 11 98888 2201', 'female'),
  ('d0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-0000000000d1', 'Theo', 'Martins', '1990-05-30', 'theo.martins@example.com', '+55 11 98888 2202', 'male'),
  ('d0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-0000000000d1', 'Ana', 'Ribeiro', '1988-08-14', 'ana.ribeiro@example.com', '+55 11 98888 2203', 'female'),
  ('e0000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-0000000000e1', 'Clara', 'Vidal', '1997-02-11', 'clara.vidal@example.com', '+55 11 98888 2301', 'female'),
  ('e0000000-0000-4000-8000-000000000012', 'e0000000-0000-4000-8000-0000000000e1', 'Hugo', 'Ferraz', '1974-09-27', 'hugo.ferraz@example.com', '+55 11 98888 2302', 'male'),
  ('e0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-0000000000e1', 'Lila', 'Chen', '1993-12-05', 'lila.chen@example.com', '+55 11 98888 2303', 'female'),
  ('66666666-6666-4666-8666-666666666666', '55555555-5555-4555-8555-555555555555', 'Quinn', 'Isolated', null, null, null, null);

insert into public.patient_accounts (patient_id, profile_id)
values
  ('44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222'),
  ('d0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-0000000000d4'),
  ('e0000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-0000000000e4');

insert into public.treatments (
  id,
  patient_id,
  name,
  category,
  body_area,
  description,
  start_date,
  status,
  created_by,
  procedure_type,
  product_name,
  protocol_code
)
values
  (
    '71000000-0000-4000-8000-000000000001',
    '44444444-4444-4444-8444-444444444444',
    'Lip augmentation',
    'Injectables',
    'Lips',
    'Hyaluronic acid for lip definition. Review at two weeks, when swelling has settled.',
    '2026-09-02',
    'completed',
    '11111111-1111-4111-8111-111111111111',
    'Lip augmentation',
    'Hyaluronic acid',
    'FACE_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000002',
    '44444444-4444-4444-8444-444444444401',
    'Chemical peel series',
    'Skin',
    'Face',
    'Medium-depth trichloroacetic acid peel. The comparison is the three-month front view.',
    '2026-06-04',
    'completed',
    '11111111-1111-4111-8111-111111111111',
    'Medium-depth peel',
    'Trichloroacetic acid',
    'FACE_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000003',
    '44444444-4444-4444-8444-444444444402',
    'Glabellar neuromodulator',
    'Injectables',
    'Glabella',
    'Planned visit. Photography consent and the baseline are still open.',
    '2026-12-08',
    'planned',
    '11111111-1111-4111-8111-111111111112',
    'Glabellar neuromodulator',
    '',
    'FACE_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000011',
    'd0000000-0000-4000-8000-000000000011',
    'Porcelain veneers',
    'Restorative',
    'Smile',
    'Lithium disilicate veneers. The review smile was taken four weeks after placement.',
    '2026-08-04',
    'completed',
    'd0000000-0000-4000-8000-0000000000d2',
    'Porcelain veneers',
    'Lithium disilicate',
    'DENTAL_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000012',
    'd0000000-0000-4000-8000-000000000012',
    'Professional whitening',
    'Whitening',
    'Smile',
    'In-office hydrogen peroxide whitening, reviewed at two weeks.',
    '2026-10-06',
    'completed',
    'd0000000-0000-4000-8000-0000000000d2',
    'In-office whitening',
    'Hydrogen peroxide',
    'DENTAL_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000013',
    'd0000000-0000-4000-8000-000000000013',
    'Implant planning',
    'Surgery',
    'Smile',
    'Planning visit. Photographs and photography consent are not recorded yet.',
    '2026-11-20',
    'planned',
    'd0000000-0000-4000-8000-0000000000d3',
    'Implant planning',
    '',
    'DENTAL_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000021',
    'e0000000-0000-4000-8000-000000000011',
    'Primary rhinoplasty',
    'Facial surgery',
    'Nose',
    'Primary rhinoplasty. The profile comparison is six months after surgery.',
    '2026-03-02',
    'completed',
    'e0000000-0000-4000-8000-0000000000e2',
    'Primary rhinoplasty',
    '',
    'FACE_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000022',
    'e0000000-0000-4000-8000-000000000012',
    'Upper blepharoplasty',
    'Facial surgery',
    'Eyelids',
    'Upper eyelid surgery. The front comparison is three months after surgery.',
    '2026-06-15',
    'completed',
    'e0000000-0000-4000-8000-0000000000e2',
    'Upper blepharoplasty',
    '',
    'FACE_STANDARD'
  ),
  (
    '71000000-0000-4000-8000-000000000023',
    'e0000000-0000-4000-8000-000000000013',
    'Consultation photographs',
    'Facial surgery',
    'Face',
    'Consultation baseline is still a draft.',
    '2026-12-02',
    'planned',
    'e0000000-0000-4000-8000-0000000000e3',
    'Consultation',
    '',
    'FACE_STANDARD'
  );

insert into public.photo_sessions (
  id,
  treatment_id,
  session_type,
  protocol_id,
  session_date,
  created_by,
  status,
  notes,
  missing_angles_reason,
  released_to_patient
)
select
  v.id,
  v.treatment_id,
  v.session_type::public.session_type,
  protocol.id,
  v.session_date::date,
  v.created_by,
  v.status::public.session_status,
  v.notes,
  v.missing_angles_reason,
  v.released_to_patient
from (
  values
    ('72000000-0000-4000-8000-000000000001'::uuid, '71000000-0000-4000-8000-000000000001'::uuid, 'baseline', 'FACE_STANDARD', '2026-09-02', '11111111-1111-4111-8111-111111111111'::uuid, 'completed', 'Front view before lip augmentation.', 'Only the front view was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000002'::uuid, '71000000-0000-4000-8000-000000000001'::uuid, 'follow_up', 'FACE_STANDARD', '2026-09-16', '11111111-1111-4111-8111-111111111111'::uuid, 'completed', 'Front view two weeks after lip augmentation.', 'Only the front view was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000003'::uuid, '71000000-0000-4000-8000-000000000002'::uuid, 'baseline', 'FACE_STANDARD', '2026-06-04', '11111111-1111-4111-8111-111111111111'::uuid, 'completed', 'Front view before the peel series.', 'Only the front view was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000004'::uuid, '71000000-0000-4000-8000-000000000002'::uuid, 'follow_up', 'FACE_STANDARD', '2026-09-03', '11111111-1111-4111-8111-111111111111'::uuid, 'completed', 'Front view three months after the peel series.', 'Only the front view was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000005'::uuid, '71000000-0000-4000-8000-000000000003'::uuid, 'baseline', 'FACE_STANDARD', '2026-12-01', '11111111-1111-4111-8111-111111111112'::uuid, 'draft', 'Baseline not started.', null, false),
    ('72000000-0000-4000-8000-000000000011'::uuid, '71000000-0000-4000-8000-000000000011'::uuid, 'baseline', 'DENTAL_STANDARD', '2026-08-04', 'd0000000-0000-4000-8000-0000000000d2'::uuid, 'completed', 'Smile before veneer preparation.', 'Only the front smile was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000012'::uuid, '71000000-0000-4000-8000-000000000011'::uuid, 'follow_up', 'DENTAL_STANDARD', '2026-09-01', 'd0000000-0000-4000-8000-0000000000d2'::uuid, 'completed', 'Smile four weeks after veneer placement.', 'Only the front smile was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000013'::uuid, '71000000-0000-4000-8000-000000000012'::uuid, 'baseline', 'DENTAL_STANDARD', '2026-10-06', 'd0000000-0000-4000-8000-0000000000d3'::uuid, 'completed', 'Smile before whitening.', 'Only the front smile was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000014'::uuid, '71000000-0000-4000-8000-000000000012'::uuid, 'follow_up', 'DENTAL_STANDARD', '2026-10-20', 'd0000000-0000-4000-8000-0000000000d3'::uuid, 'completed', 'Smile two weeks after whitening.', 'Only the front smile was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000021'::uuid, '71000000-0000-4000-8000-000000000021'::uuid, 'baseline', 'FACE_STANDARD', '2026-03-02', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 'completed', 'Left profile before rhinoplasty.', 'Only the left profile was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000022'::uuid, '71000000-0000-4000-8000-000000000021'::uuid, 'follow_up', 'FACE_STANDARD', '2026-09-02', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 'completed', 'Left profile six months after rhinoplasty.', 'Only the left profile was required for this visit.', true),
    ('72000000-0000-4000-8000-000000000023'::uuid, '71000000-0000-4000-8000-000000000022'::uuid, 'baseline', 'FACE_STANDARD', '2026-06-15', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 'completed', 'Front view before upper blepharoplasty.', 'Only the front view was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000024'::uuid, '71000000-0000-4000-8000-000000000022'::uuid, 'follow_up', 'FACE_STANDARD', '2026-09-15', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 'completed', 'Front view three months after upper blepharoplasty.', 'Only the front view was required for this visit.', false),
    ('72000000-0000-4000-8000-000000000025'::uuid, '71000000-0000-4000-8000-000000000023'::uuid, 'baseline', 'FACE_STANDARD', '2026-12-02', 'e0000000-0000-4000-8000-0000000000e3'::uuid, 'draft', 'Consultation baseline not started.', null, false)
) as v (
  id,
  treatment_id,
  session_type,
  protocol_code,
  session_date,
  created_by,
  status,
  notes,
  missing_angles_reason,
  released_to_patient
)
join public.photography_protocols as protocol
  on protocol.code = v.protocol_code
 and protocol.version = 1;

-- Hashes match local-photos/investor/*.jpg from scripts/prepare-investor-media.mjs.
-- Angle ids are generated by the migration, so the storage path is built here.
insert into public.photos (
  id,
  session_id,
  angle_id,
  body_area,
  storage_path,
  source,
  captured_at,
  uploaded_at,
  captured_by,
  width,
  height,
  mime_type,
  file_size_bytes,
  sha256,
  notes,
  upload_status
)
select
  v.id,
  v.session_id,
  angle.id,
  v.body_area,
  v.organization_id || '/' || v.patient_id || '/' || v.session_id || '/' || angle.id || '/' || v.id || '.jpg',
  'gallery',
  v.captured_at,
  v.captured_at,
  v.captured_by,
  1200,
  1600,
  'image/jpeg',
  v.file_size_bytes,
  v.sha256,
  v.notes,
  'uploaded'
from (
  values
    ('73000000-0000-4000-8000-000000000001'::uuid, '72000000-0000-4000-8000-000000000001'::uuid, '33333333-3333-4333-8333-333333333333'::uuid, '44444444-4444-4444-8444-444444444444'::uuid, 'FACE_STANDARD', 'front', 'Lips', timestamptz '2026-09-02 14:00:00+00', '11111111-1111-4111-8111-111111111111'::uuid, 151651, '63bbe5fb64008dbb516799fd0ec62e4415e35368b620d18ece34a2696c1e2899', 'Front view before lip augmentation.'),
    ('73000000-0000-4000-8000-000000000002'::uuid, '72000000-0000-4000-8000-000000000002'::uuid, '33333333-3333-4333-8333-333333333333'::uuid, '44444444-4444-4444-8444-444444444444'::uuid, 'FACE_STANDARD', 'front', 'Lips', timestamptz '2026-09-16 14:00:00+00', '11111111-1111-4111-8111-111111111111'::uuid, 137899, '38721b430d9d11b22782c81c680b5e60500c4b8913acb8fd3fa5b87324107a95', 'Front view two weeks after lip augmentation.'),
    ('73000000-0000-4000-8000-000000000003'::uuid, '72000000-0000-4000-8000-000000000003'::uuid, '33333333-3333-4333-8333-333333333333'::uuid, '44444444-4444-4444-8444-444444444401'::uuid, 'FACE_STANDARD', 'front', 'Face', timestamptz '2026-06-04 15:00:00+00', '11111111-1111-4111-8111-111111111111'::uuid, 164631, '737348fe2e121548b681af0ab51a54bfa9ee9cb058a16af1b80bf808fdc2ac4b', 'Front view before the peel series.'),
    ('73000000-0000-4000-8000-000000000004'::uuid, '72000000-0000-4000-8000-000000000004'::uuid, '33333333-3333-4333-8333-333333333333'::uuid, '44444444-4444-4444-8444-444444444401'::uuid, 'FACE_STANDARD', 'front', 'Face', timestamptz '2026-09-03 15:00:00+00', '11111111-1111-4111-8111-111111111111'::uuid, 140886, '3e822974c9fa104eb9094f6e42d87a00963ff1ba841afee311244a54a45baa4a', 'Front view three months after the peel series.'),
    ('73000000-0000-4000-8000-000000000011'::uuid, '72000000-0000-4000-8000-000000000011'::uuid, 'd0000000-0000-4000-8000-0000000000d1'::uuid, 'd0000000-0000-4000-8000-000000000011'::uuid, 'DENTAL_STANDARD', 'smile_front', 'Smile', timestamptz '2026-08-04 13:00:00+00', 'd0000000-0000-4000-8000-0000000000d2'::uuid, 161116, '3ec3cf86b0673c933b04b124bd14d17a3c9c175d381b6eb57f0f7e6883851c66', 'Front smile before veneers.'),
    ('73000000-0000-4000-8000-000000000012'::uuid, '72000000-0000-4000-8000-000000000012'::uuid, 'd0000000-0000-4000-8000-0000000000d1'::uuid, 'd0000000-0000-4000-8000-000000000011'::uuid, 'DENTAL_STANDARD', 'smile_front', 'Smile', timestamptz '2026-09-01 13:00:00+00', 'd0000000-0000-4000-8000-0000000000d2'::uuid, 149148, '430e91cf6133586eb76a3f3ea9ead822bd8818a0bbae9c9ac569488120a0a196', 'Front smile four weeks after veneers.'),
    ('73000000-0000-4000-8000-000000000013'::uuid, '72000000-0000-4000-8000-000000000013'::uuid, 'd0000000-0000-4000-8000-0000000000d1'::uuid, 'd0000000-0000-4000-8000-000000000012'::uuid, 'DENTAL_STANDARD', 'smile_front', 'Smile', timestamptz '2026-10-06 16:00:00+00', 'd0000000-0000-4000-8000-0000000000d3'::uuid, 190709, 'c72fe30c8ff221c804229e30668187ca67390567551e2058e0a143edeca3181d', 'Front smile before whitening.'),
    ('73000000-0000-4000-8000-000000000014'::uuid, '72000000-0000-4000-8000-000000000014'::uuid, 'd0000000-0000-4000-8000-0000000000d1'::uuid, 'd0000000-0000-4000-8000-000000000012'::uuid, 'DENTAL_STANDARD', 'smile_front', 'Smile', timestamptz '2026-10-20 16:00:00+00', 'd0000000-0000-4000-8000-0000000000d3'::uuid, 183215, 'ad24927adf93eac9f048cc72c9498bc38d7ad9e94be0f6d685b87de4468496a2', 'Front smile two weeks after whitening.'),
    ('73000000-0000-4000-8000-000000000021'::uuid, '72000000-0000-4000-8000-000000000021'::uuid, 'e0000000-0000-4000-8000-0000000000e1'::uuid, 'e0000000-0000-4000-8000-000000000011'::uuid, 'FACE_STANDARD', 'left_90', 'Nose', timestamptz '2026-03-02 11:00:00+00', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 161589, '2b117e7a632d97c0e8d86837d2bd3a48d5a4c3b27f65b737b02f1fb8b2ecb587', 'Left profile before rhinoplasty.'),
    ('73000000-0000-4000-8000-000000000022'::uuid, '72000000-0000-4000-8000-000000000022'::uuid, 'e0000000-0000-4000-8000-0000000000e1'::uuid, 'e0000000-0000-4000-8000-000000000011'::uuid, 'FACE_STANDARD', 'left_90', 'Nose', timestamptz '2026-09-02 11:00:00+00', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 148037, '6ee30c06d416c15b6ede8499ea68b4bbc91d7092e4a6a888a011feb423517d4c', 'Left profile six months after rhinoplasty.'),
    ('73000000-0000-4000-8000-000000000023'::uuid, '72000000-0000-4000-8000-000000000023'::uuid, 'e0000000-0000-4000-8000-0000000000e1'::uuid, 'e0000000-0000-4000-8000-000000000012'::uuid, 'FACE_STANDARD', 'front', 'Eyelids', timestamptz '2026-06-15 10:00:00+00', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 190290, '76c7c65c0a5660994ac7c9b55a0d73ce0409c65872c5a5a1307c41150842e282', 'Front view before upper blepharoplasty.'),
    ('73000000-0000-4000-8000-000000000024'::uuid, '72000000-0000-4000-8000-000000000024'::uuid, 'e0000000-0000-4000-8000-0000000000e1'::uuid, 'e0000000-0000-4000-8000-000000000012'::uuid, 'FACE_STANDARD', 'front', 'Eyelids', timestamptz '2026-09-15 10:00:00+00', 'e0000000-0000-4000-8000-0000000000e2'::uuid, 172667, '21e61bec7f4847556356f4f1f7ac169cd8503592c5406bd1cc8fedaba364197b', 'Front view three months after upper blepharoplasty.')
) as v (
  id,
  session_id,
  organization_id,
  patient_id,
  protocol_code,
  angle_code,
  body_area,
  captured_at,
  captured_by,
  file_size_bytes,
  sha256,
  notes
)
join public.photography_protocols as protocol
  on protocol.code = v.protocol_code
 and protocol.version = 1
join public.photography_angles as angle
  on angle.protocol_id = protocol.id
 and angle.code = v.angle_code;

insert into public.comparisons (
  id,
  treatment_id,
  before_photo_id,
  after_photo_id,
  alignment,
  shared_with_patient,
  shared_at,
  created_by
)
values
  ('74000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000001', '73000000-0000-4000-8000-000000000001', '73000000-0000-4000-8000-000000000002', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, true, timestamptz '2026-09-16 15:00:00+00', '11111111-1111-4111-8111-111111111111'),
  ('74000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000002', '73000000-0000-4000-8000-000000000003', '73000000-0000-4000-8000-000000000004', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, false, null, '11111111-1111-4111-8111-111111111111'),
  ('74000000-0000-4000-8000-000000000011', '71000000-0000-4000-8000-000000000011', '73000000-0000-4000-8000-000000000011', '73000000-0000-4000-8000-000000000012', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, true, timestamptz '2026-09-01 14:00:00+00', 'd0000000-0000-4000-8000-0000000000d2'),
  ('74000000-0000-4000-8000-000000000012', '71000000-0000-4000-8000-000000000012', '73000000-0000-4000-8000-000000000013', '73000000-0000-4000-8000-000000000014', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, false, null, 'd0000000-0000-4000-8000-0000000000d3'),
  ('74000000-0000-4000-8000-000000000021', '71000000-0000-4000-8000-000000000021', '73000000-0000-4000-8000-000000000021', '73000000-0000-4000-8000-000000000022', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, true, timestamptz '2026-09-02 12:00:00+00', 'e0000000-0000-4000-8000-0000000000e2'),
  ('74000000-0000-4000-8000-000000000022', '71000000-0000-4000-8000-000000000022', '73000000-0000-4000-8000-000000000023', '73000000-0000-4000-8000-000000000024', '{"x":0,"y":0,"rotation":0,"scale":1,"aligned":true}'::jsonb, false, null, 'e0000000-0000-4000-8000-0000000000e2');

insert into public.consents (patient_id, organization_id, granted_by, purpose, granted_at)
values
  ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Clinical photography', timestamptz '2026-09-02 13:30:00+00'),
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Clinical photography', timestamptz '2026-06-04 14:30:00+00'),
  ('d0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-0000000000d1', 'd0000000-0000-4000-8000-0000000000d2', 'Clinical photography', timestamptz '2026-08-04 12:30:00+00'),
  ('d0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-0000000000d1', 'd0000000-0000-4000-8000-0000000000d3', 'Clinical photography', timestamptz '2026-10-06 15:30:00+00'),
  ('e0000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-0000000000e2', 'Clinical photography', timestamptz '2026-03-02 10:30:00+00'),
  ('e0000000-0000-4000-8000-000000000012', 'e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-0000000000e2', 'Clinical photography', timestamptz '2026-06-15 09:30:00+00'),
  ('e0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-0000000000e3', 'Clinical photography', timestamptz '2026-12-02 09:00:00+00');

insert into public.progress_releases (organization_id, patient_id, comparison_id, released_by)
values
  ('33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444', '74000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', 'd0000000-0000-4000-8000-000000000011', '74000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'e0000000-0000-4000-8000-000000000011', '74000000-0000-4000-8000-000000000021', 'e0000000-0000-4000-8000-0000000000e2');

insert into public.treatment_templates (
  organization_id,
  name,
  category,
  body_area,
  protocol_code,
  follow_up_days,
  created_by
)
values
  ('33333333-3333-4333-8333-333333333333', 'Lip augmentation', 'Injectables', 'Lips', 'FACE_STANDARD', 14, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'Chemical peel series', 'Skin', 'Face', 'FACE_STANDARD', 90, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'Glabellar neuromodulator', 'Injectables', 'Glabella', 'FACE_STANDARD', 14, '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', 'Porcelain veneers', 'Restorative', 'Smile', 'DENTAL_STANDARD', 28, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'Professional whitening', 'Whitening', 'Smile', 'DENTAL_STANDARD', 14, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'Implant planning', 'Surgery', 'Smile', 'DENTAL_STANDARD', 90, 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'Primary rhinoplasty', 'Facial surgery', 'Nose', 'FACE_STANDARD', 180, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'Upper blepharoplasty', 'Facial surgery', 'Eyelids', 'FACE_STANDARD', 90, 'e0000000-0000-4000-8000-0000000000e2');

insert into public.follow_up_reminders (
  organization_id,
  treatment_id,
  due_on,
  note,
  completed_at,
  created_by
)
values
  ('33333333-3333-4333-8333-333333333333', '71000000-0000-4000-8000-000000000001', '2026-12-16', 'Three-month lip review.', null, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', '71000000-0000-4000-8000-000000000002', '2026-09-10', 'Three-month peel review completed.', timestamptz '2026-09-10 16:00:00+00', '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', '71000000-0000-4000-8000-000000000012', '2026-12-11', 'Shade stability check.', null, 'd0000000-0000-4000-8000-0000000000d3'),
  ('d0000000-0000-4000-8000-0000000000d1', '71000000-0000-4000-8000-000000000013', '2026-11-20', 'Book photographs before implant planning.', null, 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', '71000000-0000-4000-8000-000000000021', '2026-12-18', 'Nine-month profile review.', null, 'e0000000-0000-4000-8000-0000000000e2');

insert into public.clinic_catalog_options (
  organization_id,
  option_type,
  normalized_key,
  display_name,
  sort_order,
  created_by
)
values
  ('33333333-3333-4333-8333-333333333333', 'treatment_name', 'lip augmentation', 'Lip augmentation', 0, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'treatment_name', 'chemical peel series', 'Chemical peel series', 1, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'treatment_name', 'glabellar neuromodulator', 'Glabellar neuromodulator', 2, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'category', 'injectables', 'Injectables', 0, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'category', 'skin', 'Skin', 1, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'procedure_type', 'lip augmentation', 'Lip augmentation', 0, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'procedure_type', 'medium-depth peel', 'Medium-depth peel', 1, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'procedure_type', 'glabellar neuromodulator', 'Glabellar neuromodulator', 2, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'product', 'hyaluronic acid', 'Hyaluronic acid', 0, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'product', 'trichloroacetic acid', 'Trichloroacetic acid', 1, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'body_area', 'lips', 'Lips', 0, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'body_area', 'face', 'Face', 1, '11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333', 'body_area', 'glabella', 'Glabella', 2, '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', 'treatment_name', 'porcelain veneers', 'Porcelain veneers', 0, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'treatment_name', 'professional whitening', 'Professional whitening', 1, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'treatment_name', 'implant planning', 'Implant planning', 2, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'category', 'restorative', 'Restorative', 0, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'category', 'whitening', 'Whitening', 1, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'category', 'surgery', 'Surgery', 2, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'procedure_type', 'porcelain veneers', 'Porcelain veneers', 0, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'procedure_type', 'in-office whitening', 'In-office whitening', 1, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'procedure_type', 'implant planning', 'Implant planning', 2, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'product', 'lithium disilicate', 'Lithium disilicate', 0, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'product', 'hydrogen peroxide', 'Hydrogen peroxide', 1, 'd0000000-0000-4000-8000-0000000000d2'),
  ('d0000000-0000-4000-8000-0000000000d1', 'body_area', 'smile', 'Smile', 0, 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'treatment_name', 'primary rhinoplasty', 'Primary rhinoplasty', 0, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'treatment_name', 'upper blepharoplasty', 'Upper blepharoplasty', 1, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'treatment_name', 'consultation photographs', 'Consultation photographs', 2, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'category', 'facial surgery', 'Facial surgery', 0, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'procedure_type', 'primary rhinoplasty', 'Primary rhinoplasty', 0, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'procedure_type', 'upper blepharoplasty', 'Upper blepharoplasty', 1, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'procedure_type', 'consultation', 'Consultation', 2, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'body_area', 'nose', 'Nose', 0, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'body_area', 'eyelids', 'Eyelids', 1, 'e0000000-0000-4000-8000-0000000000e2'),
  ('e0000000-0000-4000-8000-0000000000e1', 'body_area', 'face', 'Face', 2, 'e0000000-0000-4000-8000-0000000000e2');

insert into public.organization_capture_settings (organization_id, guidance_enabled, updated_by)
values
  ('33333333-3333-4333-8333-333333333333', true, '11111111-1111-4111-8111-111111111111'),
  ('d0000000-0000-4000-8000-0000000000d1', true, 'd0000000-0000-4000-8000-0000000000d2'),
  ('e0000000-0000-4000-8000-0000000000e1', true, 'e0000000-0000-4000-8000-0000000000e2');

insert into public.photo_suggestions (
  organization_id,
  photo_id,
  kind,
  heuristic_version,
  status,
  confidence,
  payload,
  created_by
)
values (
  '33333333-3333-4333-8333-333333333333',
  '73000000-0000-4000-8000-000000000001',
  'framing',
  'local-1',
  'accepted',
  0.9,
  '{"summary":"Front view is level and the face fills the frame."}'::jsonb,
  '11111111-1111-4111-8111-111111111111'
);

-- Public pages. Triggers require the acting administrator, and a result cannot be
-- published until its private permission row exists. Patient names stay off these rows.
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', false);

insert into public.clinic_profiles (
  organization_id,
  slug,
  display_name,
  introduction,
  address,
  city,
  region,
  postal_code,
  country,
  phone,
  whatsapp,
  email,
  contact_name,
  website,
  social_links,
  specialties,
  languages,
  opening_hours,
  logo_path,
  cover_path,
  published,
  allow_indexing
)
values (
  '33333333-3333-4333-8333-333333333333',
  'maison-lume',
  'Maison Lume',
  'Maison Lume is a facial aesthetics studio. Injectables and skin treatments are photographed with the same view, light, and distance at every visit.',
  'Rua Exemplar, 120',
  'Sao Paulo',
  'SP',
  '01432-000',
  'Brazil',
  '+55 11 3456 1001',
  '+55 11 98888 1001',
  'maison-lume@example.com',
  'Dr. Ada Moreau',
  'https://example.com/maison-lume',
  '{"instagram":"https://example.com/maison-lume"}'::jsonb,
  'Lip definition, skin quality, neuromodulators',
  'English, Portuguese',
  'Tue–Fri 9:00–18:00, Sat 9:00–13:00',
  '33333333-3333-4333-8333-333333333333/branding/logo.webp',
  '33333333-3333-4333-8333-333333333333/branding/cover.webp',
  true,
  false
);

insert into public.clinic_showcase_results (
  id,
  organization_id,
  slug,
  title,
  category,
  procedure_type,
  body_area,
  summary,
  treatment_interval,
  before_path,
  after_path,
  published
)
values
  (
    '81000000-0000-4000-8000-000000000001',
    '33333333-3333-4333-8333-333333333333',
    'lip-definition',
    'Lip definition, two weeks',
    'Injectables',
    'Lip augmentation',
    'Lips',
    'Front view two weeks after hyaluronic acid lip augmentation. Lighting, distance, and expression match the baseline. The original photographs are unchanged.',
    '2 weeks',
    '33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000001/before.webp',
    '33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000001/after.webp',
    false
  ),
  (
    '81000000-0000-4000-8000-000000000002',
    '33333333-3333-4333-8333-333333333333',
    'skin-clarity',
    'Skin clarity, three months',
    'Skin',
    'Medium-depth peel',
    'Face',
    'Front view three months after a trichloroacetic acid peel series. The same framing and neutral expression are used for both visits.',
    '3 months',
    '33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000002/before.webp',
    '33333333-3333-4333-8333-333333333333/results/81000000-0000-4000-8000-000000000002/after.webp',
    false
  );

insert into public.clinic_publication_permissions (
  result_id,
  organization_id,
  comparison_id,
  consent_reference,
  confirmed_by
)
values
  ('81000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', '74000000-0000-4000-8000-000000000001', 'ML-PHOTO-2026-014', '11111111-1111-4111-8111-111111111111'),
  ('81000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', '74000000-0000-4000-8000-000000000002', 'ML-PHOTO-2026-021', '11111111-1111-4111-8111-111111111111');

update public.clinic_showcase_results
set published = true
where organization_id = '33333333-3333-4333-8333-333333333333';

select set_config('request.jwt.claim.sub', 'd0000000-0000-4000-8000-0000000000d2', false);

insert into public.clinic_profiles (
  organization_id,
  slug,
  display_name,
  introduction,
  address,
  city,
  region,
  postal_code,
  country,
  phone,
  whatsapp,
  email,
  contact_name,
  website,
  social_links,
  specialties,
  languages,
  opening_hours,
  logo_path,
  cover_path,
  published,
  allow_indexing
)
values (
  'd0000000-0000-4000-8000-0000000000d1',
  'nunes-dental',
  'Nunes Dental Studio',
  'Nunes Dental Studio documents smile treatments with a repeatable front-smile photograph, from the planning visit through the review.',
  'Rua Exemplar, 480',
  'Sao Paulo',
  'SP',
  '04543-000',
  'Brazil',
  '+55 11 3456 1002',
  '+55 11 98888 1002',
  'nunes-dental@example.com',
  'Dr. Rafael Nunes',
  'https://example.com/nunes-dental',
  '{"instagram":"https://example.com/nunes-dental"}'::jsonb,
  'Veneers, whitening, implant planning',
  'English, Portuguese',
  'Mon–Fri 8:00–18:00',
  'd0000000-0000-4000-8000-0000000000d1/branding/logo.webp',
  'd0000000-0000-4000-8000-0000000000d1/branding/cover.webp',
  true,
  false
);

insert into public.clinic_showcase_results (
  id,
  organization_id,
  slug,
  title,
  category,
  procedure_type,
  body_area,
  summary,
  treatment_interval,
  before_path,
  after_path,
  published
)
values
  (
    '81000000-0000-4000-8000-000000000011',
    'd0000000-0000-4000-8000-0000000000d1',
    'porcelain-veneers',
    'Porcelain veneers, four weeks',
    'Restorative',
    'Porcelain veneers',
    'Smile',
    'Front smile four weeks after lithium disilicate veneers. The photograph uses the dental protocol and the same lighting as the planning visit.',
    '4 weeks',
    'd0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000011/before.webp',
    'd0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000011/after.webp',
    false
  ),
  (
    '81000000-0000-4000-8000-000000000012',
    'd0000000-0000-4000-8000-0000000000d1',
    'smile-whitening',
    'Whitening review, two weeks',
    'Whitening',
    'In-office whitening',
    'Smile',
    'Front smile two weeks after in-office hydrogen peroxide whitening. Shade is reviewed against the baseline taken before treatment.',
    '2 weeks',
    'd0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000012/before.webp',
    'd0000000-0000-4000-8000-0000000000d1/results/81000000-0000-4000-8000-000000000012/after.webp',
    false
  );

insert into public.clinic_publication_permissions (
  result_id,
  organization_id,
  comparison_id,
  consent_reference,
  confirmed_by
)
values
  ('81000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-0000000000d1', '74000000-0000-4000-8000-000000000011', 'ND-PHOTO-2026-008', 'd0000000-0000-4000-8000-0000000000d2'),
  ('81000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-0000000000d1', '74000000-0000-4000-8000-000000000012', 'ND-PHOTO-2026-011', 'd0000000-0000-4000-8000-0000000000d2');

update public.clinic_showcase_results
set published = true
where organization_id = 'd0000000-0000-4000-8000-0000000000d1';

select set_config('request.jwt.claim.sub', 'e0000000-0000-4000-8000-0000000000e2', false);

insert into public.clinic_profiles (
  organization_id,
  slug,
  display_name,
  introduction,
  address,
  city,
  region,
  postal_code,
  country,
  phone,
  whatsapp,
  email,
  contact_name,
  website,
  social_links,
  specialties,
  languages,
  opening_hours,
  logo_path,
  cover_path,
  published,
  allow_indexing
)
values (
  'e0000000-0000-4000-8000-0000000000e1',
  'vale-institute',
  'Vale Institute',
  'Vale Institute is an aesthetic surgery practice. Facial procedures are photographed before treatment and again only after swelling has settled.',
  'Rua Exemplar, 900',
  'Sao Paulo',
  'SP',
  '04538-000',
  'Brazil',
  '+55 11 3456 1003',
  '+55 11 98888 1003',
  'vale-institute@example.com',
  'Dr. Elena Vale',
  'https://example.com/vale-institute',
  '{"instagram":"https://example.com/vale-institute"}'::jsonb,
  'Rhinoplasty, eyelid surgery',
  'English, Portuguese',
  'Mon–Thu 9:00–17:00',
  'e0000000-0000-4000-8000-0000000000e1/branding/logo.webp',
  'e0000000-0000-4000-8000-0000000000e1/branding/cover.webp',
  true,
  false
);

insert into public.clinic_showcase_results (
  id,
  organization_id,
  slug,
  title,
  category,
  procedure_type,
  body_area,
  summary,
  treatment_interval,
  before_path,
  after_path,
  published
)
values
  (
    '81000000-0000-4000-8000-000000000021',
    'e0000000-0000-4000-8000-0000000000e1',
    'rhinoplasty-profile',
    'Rhinoplasty, six months',
    'Facial surgery',
    'Primary rhinoplasty',
    'Nose',
    'Left profile six months after primary rhinoplasty, once swelling has settled. The baseline uses the same profile and head height.',
    '6 months',
    'e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000021/before.webp',
    'e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000021/after.webp',
    false
  ),
  (
    '81000000-0000-4000-8000-000000000022',
    'e0000000-0000-4000-8000-0000000000e1',
    'upper-eyelid',
    'Upper eyelid surgery, three months',
    'Facial surgery',
    'Upper blepharoplasty',
    'Eyelids',
    'Front view three months after upper blepharoplasty. The eyes are open in a relaxed expression, with the same camera distance as the baseline.',
    '3 months',
    'e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000022/before.webp',
    'e0000000-0000-4000-8000-0000000000e1/results/81000000-0000-4000-8000-000000000022/after.webp',
    false
  );

insert into public.clinic_publication_permissions (
  result_id,
  organization_id,
  comparison_id,
  consent_reference,
  confirmed_by
)
values
  ('81000000-0000-4000-8000-000000000021', 'e0000000-0000-4000-8000-0000000000e1', '74000000-0000-4000-8000-000000000021', 'VI-PHOTO-2026-003', 'e0000000-0000-4000-8000-0000000000e2'),
  ('81000000-0000-4000-8000-000000000022', 'e0000000-0000-4000-8000-0000000000e1', '74000000-0000-4000-8000-000000000022', 'VI-PHOTO-2026-006', 'e0000000-0000-4000-8000-0000000000e2');

update public.clinic_showcase_results
set published = true
where organization_id = 'e0000000-0000-4000-8000-0000000000e1';
