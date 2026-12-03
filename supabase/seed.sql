-- TuitMe demo seed. Run after BOTH migrations, preferably in a disposable
-- Supabase project or the Dashboard SQL Editor. Never use these known passwords
-- for real production users.
-- Demo password for every seeded auth user: DemoPass123!

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, email_change, email_change_token_new,
  email_change_token_current, recovery_token, reauthentication_token,
  created_at, updated_at
)
values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'demo@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Adaeze Okafor"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'chidi@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Chidi Nwosu"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'zainab@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Zainab Bello"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tunde@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Tunde Adeyemi"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'amara@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Amara Eze"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'david@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"David Mensah"}', '', '', '', '', '', '', now(), now()),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@tuitme.app', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"TuitMe Campus Team"}', '', '', '', '', '', '', now(), now())
on conflict (id) do nothing;

-- Recent Supabase Auth versions require an email identity for password login.
-- provider_id is the Auth user UUID rendered as text for the email provider.
insert into auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  u.id,
  u.id,
  u.id::text,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  'email',
  now(),
  now(),
  now()
from auth.users u
where u.id in (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000006',
  '00000000-0000-4000-8000-000000000007'
)
and not exists (
  select 1 from auth.identities i
  where i.provider = 'email' and i.provider_id = u.id::text
);

insert into public.profiles (
  id, full_name, matric_no, institution, department, level, role,
  verification_status, verified_at, bio, subjects, meetup_modes,
  campus_spot, rate_type, hourly_rate, is_available, is_admin
)
values
  ('00000000-0000-4000-8000-000000000001', 'Adaeze Okafor', 'ESUT/2023/104920', 'Enugu State University of Science and Technology', 'Computer Science', '300 Level', 'both', 'verified', now(), 'I enjoy making difficult computing ideas feel manageable. Happy to work through problems slowly and practically.', array['CSC 201', 'MTH 201', 'CSC 305'], array['in_person', 'online'], 'Main Library · Quiet Study Zone', 'free', null, true, false),
  ('00000000-0000-4000-8000-000000000002', 'Chidi Nwosu', 'UNILAG-210805', 'University of Lagos', 'Computer Science', '400 Level', 'tutor', 'verified', now(), 'Final-year CS student. I teach with diagrams, past questions, and small exercises you can try immediately.', array['CSC 301', 'MTH 201', 'PHY 101'], array['online', 'in_person'], 'Jaja Library · Group Study Room', 'free', null, true, false),
  ('00000000-0000-4000-8000-000000000003', 'Zainab Bello', 'ESUT/2022/103214', 'Enugu State University of Science and Technology', 'Accountancy', '400 Level', 'tutor', 'verified', now(), 'Patient peer tutor for accounting and economics. We will build your confidence one ledger and one graph at a time.', array['ACC 201', 'BUS 204', 'ECO 202'], array['in_person', 'study_group'], 'Faculty of Management · Reading Room', 'paid', 1500, true, false),
  ('00000000-0000-4000-8000-000000000004', 'Tunde Adeyemi', 'UNILAG-220914', 'University of Lagos', 'Mechanical Engineering', '300 Level', 'tutor', 'verified', now(), 'Engineering maths makes more sense when we solve it together. I run calm, focused problem-solving sessions.', array['MTH 301', 'MEE 201', 'CSC 202'], array['study_group', 'online'], 'Engineering Faculty · Tutorial Room 2', 'paid', 2000, true, false),
  ('00000000-0000-4000-8000-000000000005', 'Amara Eze', 'ESUT/2021/101876', 'Enugu State University of Science and Technology', 'Biochemistry', '500 Level', 'both', 'verified', now(), 'I love breaking down biological processes with simple sketches and memory aids. No question is too small.', array['BIO 202', 'CHM 201', 'BCH 301'], array['in_person', 'online', 'study_group'], 'Science Faculty · Gazebo', 'free', null, true, false),
  ('00000000-0000-4000-8000-000000000006', 'David Mensah', 'DEMO-TUTOR-006', 'Enugu State University of Science and Technology', 'Economics', '400 Level', 'tutor', 'verified', now(), 'Your GPA can improve with a clearer study system. I help with microeconomics, statistics, and exam preparation.', array['ECO 204', 'STA 201', 'ACC 101'], array['online'], 'Google Meet · Link shared after acceptance', 'free', null, true, false),
  ('00000000-0000-4000-8000-000000000007', 'TuitMe Campus Team', 'DEMO-ADMIN-007', 'TuitMe', 'Student Success', 'Staff', 'both', 'verified', now(), 'Official TuitMe notices and study support.', array[]::text[], array['online'], 'TuitMe Study Hall', 'free', null, false, true)
on conflict (id) do update set
  full_name = excluded.full_name,
  bio = excluded.bio,
  subjects = excluded.subjects,
  updated_at = now();

insert into public.match_requests (
  id, requester_id, tutor_id, course_code, topic, mode, message,
  preferred_date, preferred_time, duration_minutes, status, response_note, created_at
)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'MTH 201', 'Integration by parts', 'online', 'I understand the basics but keep getting stuck on choosing u and dv. Could we work through two past questions?', current_date + 2, '15:00', 60, 'pending', '', now() - interval '35 minutes'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003', 'ECO 202', 'Elasticity and market equilibrium', 'in_person', 'I would like to prepare for next week''s quiz with a focused review.', current_date + 1, '12:30', 45, 'accepted', 'See you at the reading room. Bring the tutorial sheet.', now() - interval '1 day'),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'CSC 201', 'Pointers and memory diagrams', 'study_group', 'Could you help our study group visualize pointers before the lab test?', current_date - 2, '16:00', 90, 'completed', 'Great session — the group has a much clearer picture now.', now() - interval '4 days'),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000002', 'CSC 301', 'Trees and graph traversal', 'online', 'I need a clearer way to trace recursive tree traversals.', current_date - 9, '14:00', 60, 'completed', 'We traced each call stack until the recursion felt natural.', now() - interval '12 days'),
  ('10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'MTH 201', 'Integration by parts', 'online', 'Could we work through two past questions before the quiz?', current_date - 15, '11:00', 60, 'completed', 'Focused and practical — you asked exactly the right questions.', now() - interval '18 days'),
  ('10000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000002', 'PHY 101', 'Vectors and free-body diagrams', 'in_person', 'I would like to practise drawing clean free-body diagrams.', current_date - 21, '10:00', 75, 'completed', 'Good progress. Keep labelling every force before solving.', now() - interval '24 days'),
  ('10000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 'ACC 201', 'Trial balance corrections', 'in_person', 'Can we reconcile a practice trial balance together?', current_date - 6, '13:00', 60, 'completed', 'You caught the transposition error quickly. Well done.', now() - interval '8 days'),
  ('10000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000003', 'BUS 204', 'Market structures', 'study_group', 'Our study group wants a simple comparison of the four market structures.', current_date - 12, '16:30', 90, 'completed', 'The comparison table made the differences stick. Thank you.', now() - interval '16 days'),
  ('10000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'CSC 301', 'Past questions walkthrough', 'online', 'Could we walk through two past exam questions on data structures?', current_date - 3, '17:00', 60, 'completed', 'Excellent session — your explanations were clear and calm.', now() - interval '60 hours')
on conflict (id) do nothing;

insert into public.session_ratings (
  id, request_id, reviewer_id, tutor_id, stars, note, created_at
)
values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 5, 'Adaeze made pointers finally click. The memory diagrams were exactly what our group needed.', now() - interval '70 hours'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000002', 5, 'Chidi traced every recursive call until I could do it on my own. Patient and precise.', now() - interval '10 days'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 5, 'The past-question practice was focused and practical. I walked in nervous and left confident.', now() - interval '16 days'),
  ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000002', 5, 'Clear free-body diagrams and a calm pace. I finally stopped mixing up tension and weight.', now() - interval '22 days'),
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 5, 'Zainab is patient and organised. The ledger corrections finally make sense.', now() - interval '6 days'),
  ('30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000003', 5, 'The market-structures comparison was simple and memorable. Great study-group energy.', now() - interval '14 days')
on conflict (id) do nothing;

insert into public.general_messages (
  id, author_id, kind, course_code, body, is_pinned, is_system, created_at, expires_at
)
values
  ('20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000007', 'shoutout', '', 'Welcome to the TuitMe Study Hall. Be kind, stay on topic, and use course codes so the right person can find you. This feed resets every Monday at 00:00 WAT.', true, true, now() - interval '2 days', null),
  ('20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005', 'offering_help', 'BIO 202', 'Offering a relaxed diagram-based review of cell division this afternoon. Two spots open at the Science Faculty gazebo.', false, false, now() - interval '18 minutes', public.next_weekly_hall_reset()),
  ('20000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'need_tutor', 'MTH 301', 'Does anyone have a clear way to approach differential equations? Hoping for a 45-minute online session before Friday.', false, false, now() - interval '42 minutes', public.next_weekly_hall_reset()),
  ('20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 'offering_help', 'ACC 201', 'I can help with trial balances and adjusting entries. Send a session request and tell me exactly where you are stuck.', false, false, now() - interval '2 hours', public.next_weekly_hall_reset()),
  ('20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000004', 'shoutout', 'CSC 202', 'Small data structures study group tomorrow at 16:00. We are comparing arrays, linked lists, and stacks.', false, false, now() - interval '4 hours', public.next_weekly_hall_reset()),
  ('20000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000001', 'offering_help', 'CSC 201', 'Offering free peer help with pointers and memory diagrams this week. I am happy to meet online or at the main library.', false, false, now() - interval '5 hours', public.next_weekly_hall_reset())
on conflict (id) do nothing;
