-- The first submission closes the attempt. Replays read its existing result.
-- Deletes stay possible for administrators until retention rules are decided.
-- The student runtime role has no DELETE grant.
CREATE FUNCTION exam.reject_submitted_attempt_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Submitted attempts are immutable'
    USING ERRCODE = '23514', CONSTRAINT = 'submitted_attempt_immutable';
END;
$$;

CREATE TRIGGER lock_submitted_attempt
  BEFORE UPDATE ON exam.attempts
  FOR EACH ROW WHEN (OLD.submitted IS NOT NULL)
  EXECUTE FUNCTION exam.reject_submitted_attempt_change();

CREATE FUNCTION exam.require_draft_attempt() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  submitted_at timestamptz;
BEGIN
  -- Check both parents if a row moves. OLD is null on insert.
  -- Hold the lock through commit so a concurrent submission waits for this
  -- write. If submission wins, check the timestamp after the wait.
  FOR submitted_at IN
    SELECT a.submitted
    FROM exam.attempts AS a
    WHERE a.id IN (OLD.attempt, NEW.attempt)
    ORDER BY a.id
    FOR SHARE
  LOOP
    IF submitted_at IS NOT NULL THEN
      RAISE EXCEPTION 'Submitted answers and scores are immutable'
        USING ERRCODE = '23514', CONSTRAINT = 'submitted_attempt_immutable';
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER lock_submitted_answers
  BEFORE INSERT OR UPDATE ON exam.items
  FOR EACH ROW EXECUTE FUNCTION exam.require_draft_attempt();

CREATE TRIGGER lock_submitted_scores
  BEFORE INSERT OR UPDATE ON exam.scores
  FOR EACH ROW EXECUTE FUNCTION exam.require_draft_attempt();
