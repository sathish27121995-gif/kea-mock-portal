-- KEA FDA/SDA preparation portal schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'student' check (role in ('student','admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en','kn')),
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('FDA','SDA')),
  title text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  title text not null,
  paper_type text not null check (paper_type in ('PYQ','MOCK','SECTIONAL')),
  year integer,
  subject text,
  duration_minutes integer not null default 90 check (duration_minutes > 0),
  total_marks numeric(7,2) not null default 100 check (total_marks > 0),
  negative_marking numeric(5,2) not null default 0.25 check (negative_marking >= 0),
  question_count integer not null default 100 check (question_count > 0),
  is_published boolean not null default false,
  instructions_en text,
  instructions_kn text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique(exam_id,title)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  paper_id uuid not null references public.papers(id) on delete cascade,
  question_number integer not null check (question_number > 0),
  subject text not null,
  topic text,
  question_en text not null,
  question_kn text not null,
  options_en jsonb not null check (jsonb_typeof(options_en) = 'array' and jsonb_array_length(options_en)=4),
  options_kn jsonb not null check (jsonb_typeof(options_kn) = 'array' and jsonb_array_length(options_kn)=4),
  correct_option_index smallint not null check (correct_option_index between 0 and 3),
  explanation_en text,
  explanation_kn text,
  official_key_note text,
  difficulty text not null default 'moderate' check (difficulty in ('easy','moderate','difficult','tricky')),
  created_at timestamptz not null default now(),
  unique(paper_id,question_number)
);

create table if not exists public.user_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  paper_id uuid not null references public.papers(id) on delete cascade,
  mode text not null check (mode in ('practice','exam')),
  status text not null default 'in_progress' check (status in ('in_progress','submitted','timed_out')),
  language text not null default 'en' check (language in ('en','kn')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  duration_seconds integer,
  total_questions integer not null default 0,
  answered_count integer not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  unanswered_count integer not null default 0,
  score numeric(8,2) not null default 0,
  accuracy numeric(6,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.user_attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.user_attempts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_index smallint check (selected_option_index between 0 and 3),
  marked_for_review boolean not null default false,
  answered_at timestamptz not null default now(),
  unique(attempt_id,question_id)
);

create table if not exists public.user_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  consecutive_correct integer not null default 0 check (consecutive_correct between 0 and 2),
  last_result text not null default 'wrong' check (last_result in ('wrong','correct')),
  is_mastered boolean not null default false,
  last_attempted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(user_id,question_id)
);

create table if not exists public.user_bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,question_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_kn text,
  body_en text,
  body_kn text,
  link_url text,
  event_date timestamptz,
  notification_type text not null default 'announcement',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_papers_exam on public.papers(exam_id,is_published,paper_type);
create index if not exists idx_questions_paper on public.questions(paper_id,question_number);
create index if not exists idx_questions_subject_topic on public.questions(subject,topic);
create index if not exists idx_attempts_user on public.user_attempts(user_id,created_at desc);
create index if not exists idx_mistakes_user on public.user_mistakes(user_id,is_mastered);

-- Create profile automatically for each new Auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'); $$;

-- Atomic import: client validates first; RLS also ensures only admins can insert.
alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.papers enable row level security;
alter table public.questions enable row level security;
alter table public.user_attempts enable row level security;
alter table public.user_attempt_answers enable row level security;
alter table public.user_mistakes enable row level security;
alter table public.user_bookmarks enable row level security;
alter table public.notifications enable row level security;

create policy "profiles read own or admin" on public.profiles for select to authenticated
using (id=(select auth.uid()) or public.is_admin());
create policy "profiles update own" on public.profiles for update to authenticated
using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy "admins manage profiles" on public.profiles for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "authenticated read active exams" on public.exams for select to authenticated using (is_active or public.is_admin());
create policy "admins manage exams" on public.exams for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "students read published papers" on public.papers for select to authenticated
using (is_published or public.is_admin());
create policy "admins manage papers" on public.papers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "students read published questions" on public.questions for select to authenticated
using (exists(select 1 from public.papers p where p.id=paper_id and p.is_published) or public.is_admin());
create policy "admins manage questions" on public.questions for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "attempts read own or admin" on public.user_attempts for select to authenticated
using (user_id=(select auth.uid()) or public.is_admin());
create policy "users create own attempts" on public.user_attempts for insert to authenticated
with check (user_id=(select auth.uid()));
create policy "users update own active attempts" on public.user_attempts for update to authenticated
using (user_id=(select auth.uid()) and status='in_progress') with check (user_id=(select auth.uid()));
create policy "admins manage attempts" on public.user_attempts for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "answers read own or admin" on public.user_attempt_answers for select to authenticated
using (user_id=(select auth.uid()) or public.is_admin());
create policy "answers insert own" on public.user_attempt_answers for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.user_attempts a where a.id=attempt_id and a.user_id=(select auth.uid()) and a.status='in_progress'));
create policy "answers update own" on public.user_attempt_answers for update to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.user_attempts a where a.id=attempt_id and a.status='in_progress'))
with check (user_id=(select auth.uid()));
create policy "admins manage answers" on public.user_attempt_answers for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "mistakes manage own" on public.user_mistakes for all to authenticated
using (user_id=(select auth.uid()) or public.is_admin())
with check (user_id=(select auth.uid()) or public.is_admin());

create policy "bookmarks manage own" on public.user_bookmarks for all to authenticated
using (user_id=(select auth.uid()) or public.is_admin())
with check (user_id=(select auth.uid()) or public.is_admin());

create policy "read published notifications" on public.notifications for select to anon,authenticated
using (is_published or public.is_admin());
create policy "admins manage notifications" on public.notifications for all to authenticated
using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.exams,public.papers,public.questions,public.notifications to authenticated;
grant select,insert,update,delete on public.user_attempts,public.user_attempt_answers,public.user_mistakes,public.user_bookmarks to authenticated;
grant select,insert,update,delete on public.profiles,public.exams,public.papers,public.questions,public.notifications to authenticated;

-- After registering your own account, promote it once:
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';


-- Public share cards expose question/options only. The answer is returned only
-- after the visitor taps "Show answer" via the RPC below.
create or replace view public.shared_questions
with (security_invoker = false) as
select q.id,q.subject,q.topic,q.question_en,q.question_kn,q.options_en,q.options_kn
from public.questions q
join public.papers p on p.id=q.paper_id
where p.is_published=true;
grant select on public.shared_questions to anon, authenticated;

create or replace function public.reveal_shared_answer(p_question_id uuid)
returns table(correct_option_index smallint,explanation_en text,explanation_kn text,official_key_note text)
language sql stable security definer set search_path = ''
as $$
  select q.correct_option_index,q.explanation_en,q.explanation_kn,q.official_key_note
  from public.questions q
  join public.papers p on p.id=q.paper_id
  where q.id=p_question_id and p.is_published=true
  limit 1;
$$;
grant execute on function public.reveal_shared_answer(uuid) to anon,authenticated;
