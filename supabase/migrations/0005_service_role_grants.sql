-- Like 0003 for signed-in users: newer Supabase projects don't grant the server's secret-key role
-- access to new tables either. The Users page reads and writes profiles with it.

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
