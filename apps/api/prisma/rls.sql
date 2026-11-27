-- Enable Row Level Security on every table in public schema
-- All access goes through NestJS server (service/direct Postgres connection),
-- locking out direct Supabase PostgREST anon & authenticated roles.

ALTER TABLE "public"."PlatformSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Package" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Theme" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."PackageTheme" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Wedding" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Guest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Wish" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."MediaAsset" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "public"."PlatformSettings" FROM anon;
    REVOKE ALL ON TABLE "public"."Package" FROM anon;
    REVOKE ALL ON TABLE "public"."Theme" FROM anon;
    REVOKE ALL ON TABLE "public"."PackageTheme" FROM anon;
    REVOKE ALL ON TABLE "public"."Wedding" FROM anon;
    REVOKE ALL ON TABLE "public"."Guest" FROM anon;
    REVOKE ALL ON TABLE "public"."Wish" FROM anon;
    REVOKE ALL ON TABLE "public"."MediaAsset" FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA "public" FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "public"."PlatformSettings" FROM authenticated;
    REVOKE ALL ON TABLE "public"."Package" FROM authenticated;
    REVOKE ALL ON TABLE "public"."Theme" FROM authenticated;
    REVOKE ALL ON TABLE "public"."PackageTheme" FROM authenticated;
    REVOKE ALL ON TABLE "public"."Wedding" FROM authenticated;
    REVOKE ALL ON TABLE "public"."Guest" FROM authenticated;
    REVOKE ALL ON TABLE "public"."Wish" FROM authenticated;
    REVOKE ALL ON TABLE "public"."MediaAsset" FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA "public" FROM authenticated;
  END IF;
END
$$;
