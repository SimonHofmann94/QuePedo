-- 030: Grammar journey — per-user progress along the map (shared/grammar/journey.ts).
--
-- One row per node a learner has attempted: a chapter's steps ('0', '1', …)
-- and its test ('test'). The app turns the passed rows into states (done /
-- current / locked); the lock itself is enforced in the server action, which
-- refuses to record a node the learner cannot open yet.
--
-- Writes go only through record_journey_attempt() (SECURITY DEFINER), so a
-- row can't be marked passed without a score, and best_pct only ever rises.
-- There is deliberately no client INSERT/UPDATE policy.

CREATE TABLE user_grammar_journey (
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    level text NOT NULL CHECK (level IN ('a1', 'a2', 'b1', 'b2', 'c1', 'c2')),
    chapter_id integer NOT NULL CHECK (chapter_id >= 0 AND chapter_id <= 99),
    step text NOT NULL CHECK (step ~ '^([0-9]{1,2}|test)$'),
    best_pct integer NOT NULL DEFAULT 0 CHECK (best_pct BETWEEN 0 AND 100),
    passed boolean NOT NULL DEFAULT false,
    attempts integer NOT NULL DEFAULT 0,
    passed_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, level, chapter_id, step)
);

ALTER TABLE user_grammar_journey ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own journey"
    ON user_grammar_journey FOR SELECT
    USING (auth.uid() = user_id);

-- record_journey_attempt — one finished step or test.
-- Pass marks: steps 70 %, tests 80 % (STEP_PASS_PCT / TEST_PASS_PCT in
-- journey.ts). Kept here too so a client can't pick its own threshold.
-- Returns whether this node now counts as passed.

CREATE OR REPLACE FUNCTION public.record_journey_attempt(
    p_level text,
    p_chapter_id integer,
    p_step text,
    p_pct integer
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_pass boolean;
  v_passed boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_level IS NULL OR lower(p_level) !~ '^(a1|a2|b1|b2|c1|c2)$' THEN
    RAISE EXCEPTION 'bad level';
  END IF;
  IF p_chapter_id IS NULL OR p_chapter_id < 0 OR p_chapter_id > 99 THEN
    RAISE EXCEPTION 'bad chapter';
  END IF;
  IF p_step IS NULL OR p_step !~ '^([0-9]{1,2}|test)$' THEN
    RAISE EXCEPTION 'bad step';
  END IF;
  IF p_pct IS NULL OR p_pct < 0 OR p_pct > 100 THEN
    RAISE EXCEPTION 'bad score';
  END IF;

  v_pass := p_pct >= CASE WHEN p_step = 'test' THEN 80 ELSE 70 END;

  INSERT INTO user_grammar_journey AS j
    (user_id, level, chapter_id, step, best_pct, passed, attempts, passed_at, updated_at)
  VALUES
    (v_uid, lower(p_level), p_chapter_id, p_step, p_pct, v_pass, 1,
     CASE WHEN v_pass THEN now() END, now())
  ON CONFLICT (user_id, level, chapter_id, step) DO UPDATE
    SET best_pct   = greatest(j.best_pct, EXCLUDED.best_pct),
        passed     = j.passed OR EXCLUDED.passed,
        attempts   = j.attempts + 1,
        passed_at  = coalesce(j.passed_at, EXCLUDED.passed_at),
        updated_at = now()
  RETURNING passed INTO v_passed;

  RETURN v_passed;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_journey_attempt(text, integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_journey_attempt(text, integer, text, integer) TO authenticated;
