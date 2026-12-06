-- Deleting a scenario checks for sessions that use it; paging history sorts by user + created_at (already indexed in V3).
CREATE INDEX IF NOT EXISTS idx_sessions_scenario ON sessions (scenario_id);

-- If the app runs as the limited engish_app role, give it the rights the new endpoints need.
-- Child rows (turns, evaluations, alternatives, notifications) are removed by ON DELETE CASCADE.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'engish_app') THEN
        GRANT DELETE ON sessions, users TO engish_app;
        GRANT INSERT, UPDATE, DELETE ON scenarios, scenario_characters TO engish_app;
        GRANT USAGE, SELECT ON SEQUENCE scenarios_id_seq TO engish_app;
    END IF;
END $$;