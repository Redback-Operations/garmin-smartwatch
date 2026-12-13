# Database

The web dashboard uses a Cloudflare D1 database.

- Database name: garmin-runs
- Binding name in Pages Functions: DB
- Tables: runs and run_points (see schema.sql)

## How it was set up

1. Created the D1 database garmin-runs in the Cloudflare dashboard.
2. Ran each statement from schema.sql in the D1 Console.
3. Added a D1 binding called DB to the garmin-cadence-web Pages project (Production).

## Using it in code

In a Pages Function the database is `context.env.DB`, for example:

    const result = await context.env.DB.prepare("SELECT * FROM runs").all();

## Why D1

We also looked at Postgres with the TimescaleDB extension for time series data.
Our data is small (about 300 points per run), so D1 with an index on
run_id and elapsed_s is enough and keeps the project simple for handover.
TimescaleDB could be a future option if the data grows a lot.

## Verify the sessions API locally

From `web/`, run `npm run build`, `npm run lint`, and
`npx tsc -p tsconfig.functions.json`. The existing regression tests run with
`node --test tests/readFitFile.test.ts tests/runCsv.test.ts`.

For the API integration test, use a fresh disposable directory and a local
Wrangler config in that directory. Set the config's `d1_databases` entry to
binding `DB`, database name `garmin-web08-test`, and a synthetic UUID as
`database_id`. Set `config` to that file's path, `state` to an empty local state
directory, and `db_id` to the same synthetic UUID. Use Wrangler 4.173.1. Set
`SITE_USER` and `SITE_PASSWORD` to disposable values in both terminals.

```sh
wrangler d1 execute garmin-web08-test --local --config "$config" --persist-to "$state" --file database/schema.sql
wrangler d1 execute garmin-web08-test --local --config "$config" --persist-to "$state" \
  --command "CREATE TRIGGER test_reject_point BEFORE INSERT ON run_points WHEN NEW.altitude_m = -123456 BEGIN SELECT RAISE(ABORT, 'test point insert failure'); END;"
wrangler pages dev dist --ip 127.0.0.1 --port 8787 --persist-to "$state" --d1 "DB=$db_id" \
  --binding "SITE_USER=$SITE_USER" --binding "SITE_PASSWORD=$SITE_PASSWORD"
```

In a second terminal, run `node --test tests/sessions.integration.ts` from
`web/`. The trigger forces a failure in a later point insert to exercise
rollback. After tests, the following query should return three runs and 573
points, with zero orphan points.

```sql
SELECT
  (SELECT COUNT(*) FROM runs) AS runs,
  (SELECT COUNT(*) FROM run_points) AS points,
  (SELECT COUNT(*) FROM run_points p LEFT JOIN runs r ON p.run_id = r.id
   WHERE r.id IS NULL) AS orphan_points;
```

## Upgrade an existing database

Fresh databases get `uploaded_at` from `schema.sql`. On an existing database
that lacks the column, apply this statement once before releasing the updated
sessions API:

```sql
ALTER TABLE runs ADD COLUMN uploaded_at TEXT;
```

The server writes an ISO 8601 UTC timestamp for new uploads. Existing runs
keep a null upload timestamp and remain readable. The list sorts by activity
start descending, then numeric run ID descending.
