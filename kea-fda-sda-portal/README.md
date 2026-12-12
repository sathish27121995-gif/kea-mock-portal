# KEA FDA & SDA Preparation Portal

A mobile-first React + Vite + Tailwind + Supabase starter. One Supabase login serves the entire app; route changes never request a second login.

## Setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in Supabase SQL Editor.
3. Copy `.env.example` to `.env.local`; add the project URL and **publishable/anon key**. Never expose `service_role`.
4. In Supabase Authentication, enable Email/Password and create your first user.
5. Add that user's UUID to `public.profiles` with `role='admin'` using SQL (see schema comments).
6. `npm install && npm run dev`; deploy the repository to Vercel and set the same environment variables.

## Important exam configuration
The requested default is 100 questions, 100 marks, 90 minutes and optional 0.25 negative marking. These are configurable paper fields, not a claim that every KEA/FDA/SDA notification uses this exact pattern. Verify each paper against its official notification before publishing.

## Bulk import JSON
See `docs/question-import.schema.json` and `docs/sample-paper.json`. The Admin importer expects an array. `correct_option_index` is zero-based (0=A, 1=B, 2=C, 3=D). The importer validates every record before inserting anything.

## Included
- Single login and role-gated admin
- Dashboard, papers, subject/topic practice, timed exam runner
- English/Kannada switcher
- Mistake notebook with two consecutive correct answers required for mastery
- Topic accuracy overview
- Public shareable question route `/question/:id`
- JSON bulk importer
- RLS policies and server-side constraints

## Production checklist
- Add your official exam dates and links in `src/config.ts`.
- Populate only licensed/authorized PYQs and verified official answer keys.
- Configure Supabase Auth redirect URLs for local and production domains.
- Add SMTP provider and rate limits in Supabase Auth.
- Test RLS with separate student/admin accounts before publishing.
- Consider moving high-volume import to a Supabase Edge Function for large papers.

## Secure frontend integration (existing Supabase project)

The existing database was migrated from an older portal. After the initial answer-key protection SQL has been run, apply `supabase/secure_frontend_patch.sql` in the Supabase SQL Editor. This patch:

- Removes direct authenticated UPDATE permission on `user_attempts` so students cannot directly alter attempt status or scores.
- Replaces `get_attempt_review(uuid)` with a version that also returns subject/topic for performance analytics.
- Adds `submit_attempt(uuid, boolean)`, which calculates and stores the score atomically on the database.

The React quiz now reads student question content from `student_questions`, saves answers in `user_attempt_answers`, uses `get_attempt_review` to reveal practice answers and submitted exam answers, and calls `submit_attempt` to submit timed exams. Mistakes and performance pages no longer directly select the protected `questions` table.

Important: apply the SQL patch before deploying this updated frontend. The frontend expects these database resources to exist. Build verification is still required in an environment where npm dependencies can be installed.
