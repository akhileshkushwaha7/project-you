-- ════════════════════════════════════════════════════════════════════
--  Project You — optional server-side seed (starter plan, all at zero)
--
--  The app already seeds itself locally on first open and uploads that
--  demo data on your first sign-in (if your cloud account is empty).
--  Use this only if you want to (re)seed an account directly in SQL:
--
--     select public.seed_project_you('<auth-user-uuid>');
--
--  Find the uuid in Supabase → Authentication → Users.
--  Creates the default categories, habits and goals with no history.
--  Dates are relative to the day you run it.
-- ════════════════════════════════════════════════════════════════════

create or replace function public.seed_project_you(uid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  today date := current_date;
  yr int := extract(year from current_date);
  c_work text := gen_random_uuid(); c_life text := gen_random_uuid(); c_content text := gen_random_uuid();
  c_health text := gen_random_uuid(); c_money text := gen_random_uuid();
  h_gym text := gen_random_uuid(); h_stretch text := gen_random_uuid(); h_med text := gen_random_uuid();
  h_learn text := gen_random_uuid(); h_wake text := gen_random_uuid(); h_save text := gen_random_uuid();
  h_nospend text := gen_random_uuid(); h_vit text := gen_random_uuid(); h_cal text := gen_random_uuid();
  g_gym text := gen_random_uuid(); g_10k text := gen_random_uuid(); g_sleep text := gen_random_uuid();
  g_japan text := gen_random_uuid(); g_lisbon text := gen_random_uuid(); g_content text := gen_random_uuid();
  g_fund text := gen_random_uuid(); g_read text := gen_random_uuid();
begin
  -- wipe existing data for that user
  delete from categories where user_id = uid; delete from tasks where user_id = uid;
  delete from habits where user_id = uid;     delete from habit_logs where user_id = uid;
  delete from goals where user_id = uid;      delete from notes where user_id = uid;
  delete from energy_logs where user_id = uid;

  insert into categories (user_id, id, name, color, "order") values
    (uid, c_work, 'Work', '#7aa2f7', 0), (uid, c_life, 'Life', '#c9a86a', 1),
    (uid, c_content, 'Content', '#bb9af7', 2), (uid, c_health, 'Health', '#6fcf97', 3),
    (uid, c_money, 'Money', '#f2c94c', 4);

  insert into habits (user_id, id, name, icon, color, days, "order", category_id) values
    (uid, h_gym, 'Gym', '🏋️', '#6fcf97', '{1,2,3,4,5}', 0, c_health),
    (uid, h_stretch, 'Stretch', '🧘', '#56ccf2', '{}', 1, c_health),
    (uid, h_med, 'Meditate', '🌙', '#bb9af7', '{}', 2, c_life),
    (uid, h_learn, 'Learn & Build', '🛠️', '#7aa2f7', '{1,2,3,4,5}', 3, c_work),
    (uid, h_wake, 'Wake 7am · Sleep by 12', '⏰', '#c9a86a', '{}', 4, c_health),
    (uid, h_save, 'Move money to savings', '💰', '#f2c94c', '{1}', 5, c_money),
    (uid, h_nospend, 'No-spend day', '🚫', '#eb5757', '{}', 6, c_money),
    (uid, h_vit, 'Vitamins', '💊', '#f2994a', '{}', 7, c_health),
    (uid, h_cal, 'Hit calorie target', '🥗', '#27ae60', '{}', 8, c_health);

  insert into goals (user_id, id, title, category, year, mode, current, target, unit, deadline, habit_id, subtasks, icon) values
    (uid, g_gym, 'Gym 150 times', 'health', yr, 'habit', 0, 150, 'sessions', today + interval '1 year', h_gym, '[]', '🏋️'),
    (uid, g_10k, 'Run a 10K', 'health', yr, 'subtasks', 0, 1, '', today + 75, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 3K without stopping', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 5K under 30 min', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 7.5K', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Race day', 'done', false)), '🏃'),
    (uid, g_sleep, 'Sleep before midnight', 'health', yr, 'habit', 0, 250, 'nights', today + interval '1 year', h_wake, '[]', '😴'),
    (uid, g_japan, 'Trip to Japan', 'travel', yr, 'subtasks', 0, 1, '', today + 120, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Save trip fund', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book flights', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book ryokan in Kyoto', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Make itinerary', 'done', false)), '🗾'),
    (uid, g_lisbon, 'Weekend in Lisbon', 'travel', yr, 'subtasks', 0, 1, '', today + 40, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Pick dates', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book flights', 'done', false)), '🇵🇹'),
    (uid, g_content, 'Publish 24 pieces of content', 'career', yr, 'manual', 0, 24, 'posts', today + interval '1 year', null, '[]', '✍️'),
    (uid, g_fund, 'Emergency fund', 'money', yr, 'manual', 0, 10000, '$', today + interval '1 year', null, '[]', '🏦'),
    (uid, g_read, 'Read 20 books', 'personal', yr, 'manual', 0, 20, 'books', today + interval '1 year', null, '[]', '📚');

end $$;

revoke all on function public.seed_project_you(uuid) from public, anon, authenticated;
