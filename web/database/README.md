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