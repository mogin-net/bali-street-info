-- Tests the parts of the database the other test files do not cover:
-- row level security and privileges, table constraints, get_report_detail(),
-- get_nearest_street_name() and the category filter of get_home_road_segments().
--
-- Test data sits in the sea south of Bali (around -9.5, 115.5), so the seeded
-- OpenStreetMap streets are never within range of it.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(38);

-- ---------------------------------------------------------------------------
-- Row level security and privileges
-- ---------------------------------------------------------------------------

SELECT ok(
    (SELECT relrowsecurity FROM pg_class WHERE oid = format('public.%I', table_name)::REGCLASS),
    format('RLS is enabled on public.%s', table_name)
)
FROM unnest(ARRAY[
    'streets', 'reports', 'report_street_segments', 'report_confirmations'
]) AS table_name;

SELECT ok(
    has_table_privilege('anon', 'public.streets', 'SELECT'),
    'anon can read streets'
);

SELECT ok(
    NOT has_table_privilege('anon', 'public.streets', 'INSERT, UPDATE, DELETE'),
    'anon cannot change streets'
);

SELECT ok(
    NOT has_table_privilege(role_name, 'public.reports', 'SELECT, INSERT, UPDATE, DELETE'),
    format('%s cannot touch the reports table directly (only through RPCs)', role_name)
)
FROM unnest(ARRAY['anon', 'authenticated']) AS role_name;

SELECT ok(
    NOT has_table_privilege('anon', 'public.report_confirmations', 'SELECT'),
    'anon cannot read confirmations'
);

SELECT ok(
    NOT has_function_privilege(role_name, 'public.import_osm_streets(JSONB)', 'EXECUTE'),
    format('%s cannot run the OSM street import', role_name)
)
FROM unnest(ARRAY['anon', 'authenticated']) AS role_name;

SELECT ok(
    has_function_privilege('anon', function_signature, 'EXECUTE'),
    format('anon can run %s', function_signature)
)
FROM unnest(ARRAY[
    'public.get_report_detail(UUID)',
    'public.get_nearest_street_name(DOUBLE PRECISION, DOUBLE PRECISION)',
    'public.get_home_road_segments(TEXT)',
    'public.resolve_street_report_route(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION)'
]) AS function_signature;

-- ---------------------------------------------------------------------------
-- Test data
-- ---------------------------------------------------------------------------

INSERT INTO public.streets (uuid, osm_way_id, name, coordinates)
VALUES
    ('a0000000-0000-4000-8000-000000000001', 9150000000000000001,
     'Jalan Uji Detail',
     ST_GeomFromText('LINESTRING(115.5000 -9.5000, 115.5010 -9.5000)', 4326)),
    ('a0000000-0000-4000-8000-000000000002', 9150000000000000002,
     NULL,
     ST_GeomFromText('LINESTRING(115.5010 -9.5000, 115.5020 -9.5000)', 4326)),
    ('a0000000-0000-4000-8000-000000000003', 9150000000000000003,
     '',
     ST_GeomFromText('LINESTRING(115.6000 -9.5000, 115.6010 -9.5000)', 4326));

INSERT INTO public.reports (
    uuid, category, status, description, is_car_forbidden, is_motorcycle_forbidden
)
VALUES (
    'b0000000-0000-4000-8000-000000000001', 'upacara', 'closed',
    'Upacara adat', TRUE, FALSE
);

INSERT INTO public.report_street_segments (
    report_uuid, street_uuid, start_fraction, end_fraction, segment_order
)
VALUES
    ('b0000000-0000-4000-8000-000000000001',
     'a0000000-0000-4000-8000-000000000001', 0.2, 1.0, 1),
    ('b0000000-0000-4000-8000-000000000001',
     'a0000000-0000-4000-8000-000000000002', 0.0, 0.5, 2);

INSERT INTO auth.users (
    id, instance_id, aud, role, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, is_anonymous
)
SELECT user_id, NULL, 'authenticated', 'authenticated',
       '{"provider":"anonymous","providers":["anonymous"]}'::JSONB,
       '{}'::JSONB, statement_timestamp(), statement_timestamp(), TRUE
FROM unnest(ARRAY[
    'c0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000003'
]::UUID[]) AS user_id;

-- Two users say "still closed", one says "open". The vote without a user
-- (e.g. from a deleted account) must not be counted.
INSERT INTO public.report_confirmations (report_uuid, user_uuid, is_still_closed)
VALUES
    ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', TRUE),
    ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', TRUE),
    ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000003', FALSE),
    ('b0000000-0000-4000-8000-000000000001', NULL, FALSE);

-- A closed report in the same category whose 72-hour window has elapsed, but
-- which expire_stale_reports() has not marked as expired yet.
INSERT INTO public.reports (uuid, category, status, dt_created)
VALUES (
    'b0000000-0000-4000-8000-000000000002', 'upacara', 'closed',
    statement_timestamp() - INTERVAL '73 hours'
);

INSERT INTO public.report_street_segments (
    report_uuid, street_uuid, start_fraction, end_fraction, segment_order
)
VALUES (
    'b0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000003', 0.0, 1.0, 1
);

-- ---------------------------------------------------------------------------
-- Constraints
-- ---------------------------------------------------------------------------

SELECT throws_ok(
    $$INSERT INTO public.reports (category, status) VALUES ('lainnya', 'unknown')$$,
    '23514', NULL,
    'a report status must be open, closed or expired'
);

SELECT throws_ok(
    $$INSERT INTO public.reports (category) VALUES ('Perbaikan')$$,
    '23514', NULL,
    'a report category must be one of the lowercase categories'
);

SELECT throws_ok(
    $$INSERT INTO public.reports (category, valid_from, valid_until)
      VALUES ('lainnya', NOW(), NOW() - INTERVAL '1 hour')$$,
    '23514', NULL,
    'valid_until must be after valid_from'
);

SELECT throws_ok(
    $$INSERT INTO public.report_street_segments (
          report_uuid, street_uuid, start_fraction, end_fraction, segment_order)
      VALUES ('b0000000-0000-4000-8000-000000000001',
              'a0000000-0000-4000-8000-000000000003', 0.6, 0.4, 3)$$,
    '23514', NULL,
    'a segment must start before it ends'
);

SELECT throws_ok(
    $$INSERT INTO public.report_street_segments (
          report_uuid, street_uuid, start_fraction, end_fraction, segment_order)
      VALUES ('b0000000-0000-4000-8000-000000000001',
              'a0000000-0000-4000-8000-000000000003', 0.0, 1.5, 3)$$,
    '23514', NULL,
    'segment fractions must be between 0 and 1'
);

SELECT throws_ok(
    $$INSERT INTO public.report_street_segments (
          report_uuid, street_uuid, start_fraction, end_fraction, segment_order)
      VALUES ('b0000000-0000-4000-8000-000000000001',
              'a0000000-0000-4000-8000-000000000003', 0.0, 1.0, 1)$$,
    '23505', NULL,
    'two segments of one report cannot share a segment_order'
);

SELECT throws_ok(
    $$INSERT INTO public.report_confirmations (report_uuid, user_uuid, is_still_closed)
      VALUES ('b0000000-0000-4000-8000-000000000001',
              'c0000000-0000-4000-8000-000000000001', FALSE)$$,
    '23505', NULL,
    'a user can confirm a report only once'
);

SELECT throws_ok(
    $$DELETE FROM public.streets WHERE uuid = 'a0000000-0000-4000-8000-000000000001'$$,
    '23503', NULL,
    'a street used by a report cannot be deleted'
);

-- ---------------------------------------------------------------------------
-- get_report_detail()
-- ---------------------------------------------------------------------------

SELECT is_empty(
    $$SELECT * FROM public.get_report_detail('b0000000-0000-4000-8000-0000000000ff')$$,
    'get_report_detail returns no row for an unknown report'
);

SELECT results_eq(
    $$SELECT report_id, category::TEXT, report_status::TEXT, description,
             is_car_forbidden, is_motorcycle_forbidden
      FROM public.get_report_detail('b0000000-0000-4000-8000-000000000001')$$,
    $$VALUES ('b0000000-0000-4000-8000-000000000001'::UUID, 'upacara', 'closed',
              'Upacara adat', TRUE, FALSE)$$,
    'get_report_detail returns the report fields'
);

SELECT is(
    (SELECT ARRAY(
        SELECT unnest(string_to_array(street_name, ', ')) ORDER BY 1
     ) FROM public.get_report_detail('b0000000-0000-4000-8000-000000000001')),
    ARRAY(SELECT unnest(ARRAY['Jalan Uji Detail', 'Jalan tanpa nama']) ORDER BY 1),
    'get_report_detail lists every street once and names unnamed streets'
);

SELECT results_eq(
    $$SELECT closed_count, open_count
      FROM public.get_report_detail('b0000000-0000-4000-8000-000000000001')$$,
    $$VALUES (2::BIGINT, 1::BIGINT)$$,
    'get_report_detail counts one vote per user and ignores votes without a user'
);

-- ---------------------------------------------------------------------------
-- get_nearest_street_name()
-- ---------------------------------------------------------------------------

-- 0.00002 degrees of latitude is about 2.2 m; 0.0001 is about 11 m.
SELECT is(
    public.get_nearest_street_name(-9.49998, 115.5005),
    'Jalan Uji Detail',
    'get_nearest_street_name finds a street about 2 m away'
);

SELECT is(
    public.get_nearest_street_name(-9.4999, 115.5005),
    NULL,
    'get_nearest_street_name returns NULL when no street is within 5 m'
);

SELECT is(
    public.get_nearest_street_name(-9.50001, 115.6005),
    'Jalan tanpa nama',
    'get_nearest_street_name names a street with an empty name "Jalan tanpa nama"'
);

SELECT is(
    public.get_nearest_street_name(95, 115.5005),
    NULL,
    'get_nearest_street_name returns NULL for an invalid latitude'
);

-- ---------------------------------------------------------------------------
-- get_home_road_segments(p_category)
-- ---------------------------------------------------------------------------

SELECT is(
    (SELECT count(*) FROM pg_proc
     WHERE proname = 'get_home_road_segments'
       AND pronamespace = 'public'::REGNAMESPACE),
    1::BIGINT,
    'there is exactly one get_home_road_segments function (no ambiguous overloads)'
);

SELECT ok(
    EXISTS (SELECT 1 FROM public.get_home_road_segments('upacara')
            WHERE report_id = 'b0000000-0000-4000-8000-000000000001'),
    'get_home_road_segments(category) shows an active report in that category'
);

SELECT ok(
    NOT EXISTS (SELECT 1 FROM public.get_home_road_segments('perbaikan')
                WHERE report_id = 'b0000000-0000-4000-8000-000000000001'),
    'get_home_road_segments(category) hides reports in other categories'
);

SELECT ok(
    NOT EXISTS (SELECT 1 FROM public.get_home_road_segments('upacara')
                WHERE report_id = 'b0000000-0000-4000-8000-000000000002'),
    'get_home_road_segments(category) hides a report older than 72 hours before Cron expires it'
);

-- ---------------------------------------------------------------------------
-- The public API works for an anonymous visitor
-- ---------------------------------------------------------------------------

SET LOCAL ROLE anon;

SELECT results_eq(
    $$SELECT closed_count, open_count
      FROM public.get_report_detail('b0000000-0000-4000-8000-000000000001')$$,
    $$VALUES (2::BIGINT, 1::BIGINT)$$,
    'anon can read a report through get_report_detail despite RLS'
);

SELECT is(
    public.get_nearest_street_name(-9.49998, 115.5005),
    'Jalan Uji Detail',
    'anon can look up the nearest street name'
);

SELECT throws_ok(
    $$SELECT * FROM public.reports$$,
    '42501', NULL,
    'anon gets permission denied when reading reports directly'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
