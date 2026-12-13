-- Local/CI only. A production server role must be provisioned separately.
BEGIN;
DO $guard$
BEGIN
  IF current_database() <> 'erp_lab' THEN
    RAISE EXCEPTION 'demo role setup requires dedicated erp_lab database';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'erp_lab_app') THEN
    CREATE ROLE erp_lab_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$guard$;
GRANT USAGE ON SCHEMA erp_lab TO erp_lab_app;
GRANT EXECUTE ON FUNCTION erp_lab.post_movement(uuid,uuid,uuid,uuid,text,integer) TO erp_lab_app;
COMMIT;
