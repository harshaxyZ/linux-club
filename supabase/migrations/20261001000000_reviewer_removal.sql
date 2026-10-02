-- Reviewers can be removed from the console.
--
-- public.admins.invited_by and public.admin_invitations.invited_by both reference
-- public.admins(id) with the default ON DELETE NO ACTION, so deleting a reviewer
-- who had invited anyone failed with a foreign-key violation. Deleting a reviewer
-- now keeps the people they invited (and the invitation audit rows) and simply
-- forgets who invited them.
--
-- Idempotent: a foreign key on invited_by is only dropped when it is not already
-- ON DELETE SET NULL, and the replacement is only added when no such key exists,
-- so a re-run changes nothing (no drop/re-add, no table re-validation).

ALTER TABLE public.admin_invitations ALTER COLUMN invited_by DROP NOT NULL;

DO $$
DECLARE
    tbl TEXT;
    con TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['admins', 'admin_invitations']
    LOOP
        -- Drop invited_by -> admins(id) keys with any other ON DELETE action.
        FOR con IN
            SELECT c.conname
            FROM pg_constraint c
            JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
            WHERE c.contype = 'f'
              AND c.conrelid = format('public.%I', tbl)::regclass
              AND c.confrelid = 'public.admins'::regclass
              AND a.attname = 'invited_by'
              AND c.confdeltype <> 'n'  -- 'n' = SET NULL
        LOOP
            EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT %I', tbl, con);
        END LOOP;

        -- Add the SET NULL key unless one is already there (under any name).
        IF NOT EXISTS (
            SELECT 1
            FROM pg_constraint c
            JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
            WHERE c.contype = 'f'
              AND c.conrelid = format('public.%I', tbl)::regclass
              AND c.confrelid = 'public.admins'::regclass
              AND a.attname = 'invited_by'
              AND c.confdeltype = 'n'
        ) THEN
            EXECUTE format(
                'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (invited_by) REFERENCES public.admins(id) ON DELETE SET NULL',
                tbl,
                tbl || '_invited_by_fkey'
            );
        END IF;
    END LOOP;
END
$$;
