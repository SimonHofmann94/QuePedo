-- 029_quick_api_tokens.sql
--
-- Personal access tokens for the iPhone quick-translate endpoint
-- (web/src/app/api/quick/route.ts), used by the iOS Shortcut.
--
-- A Shortcut can't do the Supabase OAuth dance, so the user creates a long
-- random token in their profile and pastes it into the Shortcut once. Only the
-- SHA-256 hash is stored; the plain token is shown exactly once.
--
-- The endpoint has no user session, so everything it does goes through the
-- SECURITY DEFINER functions below, each keyed by the token hash. Guessing a
-- 256-bit token is not a realistic attack, so they are executable by anon.
-- No service-role key is involved.
--
-- Each token is capped at QUICK_DAILY_LIMIT uses per UTC day so a leaked token
-- can't run up the AI bill.

CREATE TABLE IF NOT EXISTS public.api_tokens (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name          text NOT NULL DEFAULT 'iPhone' CHECK (char_length(name) BETWEEN 1 AND 60),
  token_hash    text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_used_at  timestamptz,
  uses_date     date,
  uses_today    integer NOT NULL DEFAULT 0,
  revoked_at    timestamptz
);

CREATE INDEX IF NOT EXISTS idx_api_tokens_user_id ON public.api_tokens(user_id);

ALTER TABLE public.api_tokens ENABLE ROW LEVEL SECURITY;

-- Users manage their own tokens from the profile page. No UPDATE policy:
-- revoking is a DELETE, and the usage counters are written only by
-- quick_use_token below.
DROP POLICY IF EXISTS "Users can view their own api tokens" ON public.api_tokens;
CREATE POLICY "Users can view their own api tokens"
  ON public.api_tokens FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own api tokens" ON public.api_tokens;
CREATE POLICY "Users can create their own api tokens"
  ON public.api_tokens FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own api tokens" ON public.api_tokens;
CREATE POLICY "Users can delete their own api tokens"
  ON public.api_tokens FOR DELETE
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- quick_use_token: authenticate + count one use. Returns the owner's id, or
-- NULL for an unknown/revoked token. Raises 'quick_rate_limited' past the cap.

CREATE OR REPLACE FUNCTION public.quick_use_token(p_token_hash text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  quick_daily_limit constant integer := 200;
  v_token public.api_tokens%ROWTYPE;
BEGIN
  SELECT * INTO v_token
  FROM public.api_tokens
  WHERE token_hash = p_token_hash AND revoked_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_token.uses_date = CURRENT_DATE AND v_token.uses_today >= quick_daily_limit THEN
    RAISE EXCEPTION 'quick_rate_limited';
  END IF;

  UPDATE public.api_tokens
  SET last_used_at = now(),
      uses_today = CASE WHEN uses_date = CURRENT_DATE THEN uses_today + 1 ELSE 1 END,
      uses_date = CURRENT_DATE
  WHERE id = v_token.id;

  RETURN v_token.user_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- quick_term_exists: does the token owner already have this term?

CREATE OR REPLACE FUNCTION public.quick_term_exists(p_token_hash text, p_term text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_vocabulary v
    JOIN public.api_tokens t ON t.user_id = v.user_id
    WHERE t.token_hash = p_token_hash
      AND t.revoked_at IS NULL
      AND lower(v.term) = lower(trim(p_term))
  );
$$;

-- ---------------------------------------------------------------------------
-- quick_add_vocabulary: save a word the user confirmed in the Shortcut.
-- Returns 'added', 'exists', or 'unauthorized'.

CREATE OR REPLACE FUNCTION public.quick_add_vocabulary(
  p_token_hash        text,
  p_term              text,
  p_translations      jsonb,
  p_context_sentence  text,
  p_difficulty_rating integer,
  p_tags              text[],
  p_synonyms          text[],
  p_input             text
)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE
  v_user_id uuid;
  v_term text := trim(p_term);
BEGIN
  SELECT user_id INTO v_user_id
  FROM public.api_tokens
  WHERE token_hash = p_token_hash AND revoked_at IS NULL;

  IF v_user_id IS NULL THEN
    RETURN 'unauthorized';
  END IF;

  IF v_term = '' OR char_length(v_term) > 200 OR jsonb_typeof(p_translations) <> 'object' THEN
    RAISE EXCEPTION 'quick_invalid_word';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_vocabulary
    WHERE user_id = v_user_id AND lower(term) = lower(v_term)
  ) THEN
    RETURN 'exists';
  END IF;

  INSERT INTO public.user_vocabulary
    (user_id, term, translations, context_sentence, difficulty_rating, tags, synonyms, source, ai_prompt)
  VALUES (
    v_user_id,
    v_term,
    p_translations,
    left(p_context_sentence, 500),
    LEAST(GREATEST(COALESCE(p_difficulty_rating, 1), 1), 5),
    COALESCE(p_tags, '{}'),
    COALESCE(p_synonyms, '{}'),
    'ai_generated',
    left('iPhone: ' || COALESCE(p_input, ''), 300)
  );

  RETURN 'added';
END;
$$;

REVOKE ALL ON FUNCTION public.quick_use_token(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.quick_term_exists(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.quick_add_vocabulary(text, text, jsonb, text, integer, text[], text[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.quick_use_token(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quick_term_exists(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quick_add_vocabulary(text, text, jsonb, text, integer, text[], text[], text) TO anon, authenticated;
