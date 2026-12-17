-- ════════════════════════════════════════════════════════════════════
--  Project You — optional server-side seed
--
--  The app already seeds itself locally on first open and uploads that
--  demo data on your first sign-in (if your cloud account is empty).
--  Use this only if you want to (re)seed an account directly in SQL:
--
--     select public.seed_project_you('<auth-user-uuid>');
--
--  Find the uuid in Supabase → Authentication → Users.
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
  d date; h record;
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

  -- ~70% completion over the past 45 days
  for h in select id, days from habits where user_id = uid loop
    for d in select generate_series(today - 45, today - 1, interval '1 day')::date loop
      if (cardinality(h.days) = 0 or extract(dow from d)::int = any(h.days)) and random() < 0.7 then
        insert into habit_logs (user_id, id, habit_id, date, done) values (uid, h.id || '_' || d, h.id, d, true);
      end if;
    end loop;
  end loop;

  insert into goals (user_id, id, title, category, year, mode, current, target, unit, deadline, habit_id, subtasks, icon) values
    (uid, g_gym, 'Gym 150 times', 'health', yr, 'habit', 0, 150, 'sessions', make_date(yr,12,31), h_gym, '[]', '🏋️'),
    (uid, g_10k, 'Run a 10K', 'health', yr, 'subtasks', 0, 1, '', today + 75, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 3K without stopping', 'done', true),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 5K under 30 min', 'done', true),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Run 7.5K', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Race day', 'done', false)), '🏃'),
    (uid, g_sleep, 'Sleep before midnight', 'health', yr, 'habit', 0, 250, 'nights', make_date(yr,12,31), h_wake, '[]', '😴'),
    (uid, g_japan, 'Trip to Japan', 'travel', yr, 'subtasks', 0, 1, '', today + 120, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Save trip fund', 'done', true),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book flights', 'done', true),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book ryokan in Kyoto', 'done', false),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Make itinerary', 'done', false)), '🗾'),
    (uid, g_lisbon, 'Weekend in Lisbon', 'travel', yr, 'subtasks', 0, 1, '', today + 40, null,
      jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'title', 'Pick dates', 'done', true),
                        jsonb_build_object('id', gen_random_uuid(), 'title', 'Book flights', 'done', false)), '🇵🇹'),
    (uid, g_content, 'Publish 24 pieces of content', 'career', yr, 'manual', 15, 24, 'posts', make_date(yr,12,31), null, '[]', '✍️'),
    (uid, g_fund, 'Emergency fund', 'money', yr, 'manual', 7200, 10000, '$', make_date(yr,12,31), null, '[]', '🏦'),
    (uid, g_read, 'Read 20 books', 'personal', yr, 'manual', 14, 20, 'books', make_date(yr,12,31), null, '[]', '📚');

  insert into tasks (user_id, id, title, category_id, date, time, period, priority, recurrence, is_event, goal_id, tags) values
    (uid, gen_random_uuid(), 'Morning pages + plan the day', c_life, today - 30, '07:30', 'morning', 'medium', 'daily', false, null, '{}'),
    (uid, gen_random_uuid(), 'Deep work: finish product spec', c_work, today, '09:00', 'morning', 'high', 'none', false, null, '{focus}'),
    (uid, gen_random_uuid(), 'Gym — upper body', c_health, today, '13:00', 'afternoon', 'high', 'none', false, null, '{training}'),
    (uid, gen_random_uuid(), 'Edit video for Sunday post', c_content, today, '15:00', 'afternoon', 'medium', 'none', false, g_content, '{youtube}'),
    (uid, gen_random_uuid(), 'Check budget & log expenses', c_money, today - 7, '16:30', 'afternoon', 'low', 'weekly', false, null, '{}'),
    (uid, gen_random_uuid(), 'Dinner with Maya', c_life, today, '19:30', 'evening', 'medium', 'none', true, null, '{}'),
    (uid, gen_random_uuid(), 'Read 20 pages', c_life, today - 14, '22:00', 'evening', 'low', 'daily', false, g_read, '{}'),
    (uid, gen_random_uuid(), 'Team planning', c_work, today + 1, '10:00', 'morning', 'high', 'none', true, null, '{}'),
    (uid, gen_random_uuid(), 'Book Lisbon flights', c_life, today + 2, null, 'morning', 'high', 'none', false, g_lisbon, '{}'),
    (uid, gen_random_uuid(), 'Dentist', c_health, today + 5, '15:30', 'afternoon', 'medium', 'none', true, null, '{}'),
    (uid, gen_random_uuid(), 'Pay credit card', c_money, today + 8, null, 'morning', 'high', 'monthly', false, null, '{}');

  insert into energy_logs (user_id, id, date, value)
    select uid, g::date::text, g::date, 50 + floor(random() * 40)::int
    from generate_series(today - 14, today, interval '1 day') g;

  insert into notes (user_id, id, title, body, pinned, goal_id, date) values
    (uid, gen_random_uuid(), 'Why I''m doing this', 'This year is about building a life I actually enjoy living.', true, null, null),
    (uid, gen_random_uuid(), 'Japan ideas', 'Kyoto temples at sunrise, Naoshima art island, onsen in Hakone.', false, g_japan, null),
    (uid, gen_random_uuid(), 'Today''s reflection', 'Energy felt good after the morning walk.', false, null, today);
end $$;

revoke all on function public.seed_project_you(uuid) from public, anon, authenticated;
