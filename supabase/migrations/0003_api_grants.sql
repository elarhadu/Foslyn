-- Newer Supabase projects don't grant the API roles access to new tables automatically,
-- so grant it explicitly. Only signed-in users get access; row level security still applies.

grant usage on schema public to authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Signed-out visitors get nothing, including the database functions.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from anon, public;

-- Apply the same to anything future migrations create.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
alter default privileges in schema public revoke execute on functions from anon, public;
