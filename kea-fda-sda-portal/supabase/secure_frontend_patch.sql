-- Run this AFTER the earlier student_questions / get_attempt_review security script.
-- It prevents students from directly changing attempt status or scores.

BEGIN;

-- Students may create and read their own attempts, but submission is server-side.
REVOKE UPDATE ON TABLE public.user_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.user_attempts TO authenticated;

-- Replace the review function so performance analytics can group by subject/topic.
DROP FUNCTION IF EXISTS public.get_attempt_review(uuid);
CREATE FUNCTION public.get_attempt_review(p_attempt_id uuid)
RETURNS TABLE (
    question_id uuid,
    question_number integer,
    subject text,
    topic text,
    question_en text,
    question_kn text,
    options_en jsonb,
    options_kn jsonb,
    selected_option_index smallint,
    correct_option_index smallint,
    explanation_en text,
    explanation_kn text,
    official_key_note text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_mode text;
    v_status text;
BEGIN
    SELECT a.user_id, a.mode, a.status
      INTO v_user_id, v_mode, v_status
    FROM public.user_attempts a
    WHERE a.id = p_attempt_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Attempt not found';
    END IF;

    IF v_user_id <> (SELECT auth.uid()) AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF NOT public.is_admin()
       AND v_mode = 'exam'
       AND v_status NOT IN ('submitted','timed_out') THEN
        RAISE EXCEPTION 'Exam answers are available only after submission';
    END IF;

    RETURN QUERY
    SELECT q.id, q.question_number, q.subject, q.topic,
           q.question_en, q.question_kn, q.options_en, q.options_kn,
           aa.selected_option_index, q.correct_option_index,
           q.explanation_en, q.explanation_kn, q.official_key_note
    FROM public.user_attempt_answers aa
    JOIN public.questions q ON q.id = aa.question_id
    WHERE aa.attempt_id = p_attempt_id
    ORDER BY q.question_number;
END;
$$;

REVOKE ALL ON FUNCTION public.get_attempt_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_attempt_review(uuid) TO authenticated;

-- Submit and score an attempt atomically on the database.
CREATE OR REPLACE FUNCTION public.submit_attempt(
    p_attempt_id uuid,
    p_timed_out boolean DEFAULT false
)
RETURNS TABLE (
    score numeric,
    total_marks numeric,
    correct_count integer,
    wrong_count integer,
    unanswered_count integer,
    accuracy numeric,
    status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_paper_id uuid;
    v_status text;
    v_started_at timestamptz;
    v_negative numeric;
    v_total integer;
    v_correct integer;
    v_wrong integer;
    v_unanswered integer;
    v_score numeric;
    v_accuracy numeric;
    v_total_marks numeric;
BEGIN
    SELECT a.user_id, a.paper_id, a.status, a.started_at,
           p.negative_marking, p.total_marks
      INTO v_user_id, v_paper_id, v_status, v_started_at,
           v_negative, v_total_marks
    FROM public.user_attempts a
    JOIN public.papers p ON p.id = a.paper_id
    WHERE a.id = p_attempt_id
    FOR UPDATE OF a;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Attempt not found';
    END IF;

    IF v_user_id <> (SELECT auth.uid()) AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF v_status IN ('submitted','timed_out') THEN
        RETURN QUERY
        SELECT a.score, v_total_marks, a.correct_count, a.wrong_count,
               a.unanswered_count, a.accuracy, a.status
        FROM public.user_attempts a WHERE a.id = p_attempt_id;
        RETURN;
    END IF;

    SELECT
        COUNT(*)::integer,
        COUNT(*) FILTER (WHERE aa.selected_option_index = q.correct_option_index)::integer,
        COUNT(*) FILTER (WHERE aa.selected_option_index IS NOT NULL
                          AND aa.selected_option_index <> q.correct_option_index)::integer,
        COUNT(*) FILTER (WHERE aa.selected_option_index IS NULL)::integer
    INTO v_total, v_correct, v_wrong, v_unanswered
    FROM public.questions q
    LEFT JOIN public.user_attempt_answers aa
      ON aa.question_id = q.id AND aa.attempt_id = p_attempt_id
    WHERE q.paper_id = v_paper_id;

    v_score := v_correct - (v_wrong * COALESCE(v_negative,0));
    v_accuracy := CASE WHEN v_total - v_unanswered > 0
                       THEN ROUND(v_correct::numeric * 100 / (v_total-v_unanswered),2)
                       ELSE 0 END;

    UPDATE public.user_attempts
    SET status = CASE WHEN p_timed_out THEN 'timed_out' ELSE 'submitted' END,
        submitted_at = now(),
        duration_seconds = GREATEST(0, EXTRACT(EPOCH FROM (now()-v_started_at))::integer),
        total_questions = v_total,
        answered_count = v_total-v_unanswered,
        correct_count = v_correct,
        wrong_count = v_wrong,
        unanswered_count = v_unanswered,
        score = v_score,
        accuracy = v_accuracy
    WHERE id = p_attempt_id;

    RETURN QUERY
    SELECT a.score, v_total_marks, a.correct_count, a.wrong_count,
           a.unanswered_count, a.accuracy, a.status
    FROM public.user_attempts a WHERE a.id = p_attempt_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_attempt(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_attempt(uuid,boolean) TO authenticated;

COMMIT;
