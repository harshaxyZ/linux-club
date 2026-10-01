-- Reviewers can be removed from the console.
--
-- public.admins.invited_by and public.admin_invitations.invited_by both reference
-- public.admins(id) with the default ON DELETE NO ACTION, so deleting a reviewer
-- who had invited anyone failed with a foreign-key violation. Deleting a reviewer
-- now keeps the people they invited (and the invitation audit rows) and simply
-- forgets who invited them. Safe to re-run.

ALTER TABLE public.admin_invitations ALTER COLUMN invited_by DROP NOT NULL;

DO $$
DECLARE
    con TEXT;
BEGIN
    FOR con IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
        WHERE c.contype = 'f'
          AND c.conrelid = 'public.admins'::regclass
          AND c.confrelid = 'public.admins'::regclass
          AND a.attname = 'invited_by'
    LOOP
        EXECUTE format('ALTER TABLE public.admins DROP CONSTRAINT %I', con);
    END LOOP;

    FOR con IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
        WHERE c.contype = 'f'
          AND c.conrelid = 'public.admin_invitations'::regclass
          AND c.confrelid = 'public.admins'::regclass
          AND a.attname = 'invited_by'
    LOOP
        EXECUTE format('ALTER TABLE public.admin_invitations DROP CONSTRAINT %I', con);
    END LOOP;
END
$$;

ALTER TABLE public.admins
    ADD CONSTRAINT admins_invited_by_fkey
    FOREIGN KEY (invited_by) REFERENCES public.admins(id) ON DELETE SET NULL;

ALTER TABLE public.admin_invitations
    ADD CONSTRAINT admin_invitations_invited_by_fkey
    FOREIGN KEY (invited_by) REFERENCES public.admins(id) ON DELETE SET NULL;
