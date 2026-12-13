// Run only against disposable local Pages/D1. See database/README.md.
import assert from "node:assert/strict";
import test from "node:test";
import run1 from "../sample-data/R001_run1.json" with { type: "json" };
import run2 from "../sample-data/R001_run2.json" with { type: "json" };

const base = new URL(process.env.SESSIONS_TEST_URL ?? "http://127.0.0.1:8787");
assert.equal(base.hostname, "127.0.0.1", "Use a local test server");
const endpoint = new URL("/api/sessions", base);
const { SITE_USER, SITE_PASSWORD } = process.env;
assert.ok(SITE_USER && SITE_PASSWORD, "Set disposable local auth values");
const authorization = "Basic " + Buffer.from(`${SITE_USER}:${SITE_PASSWORD}`).toString("base64");

function call(path = "", options?: RequestInit) {
  return fetch(endpoint.href + path, {
    ...options,
    redirect: "error",
    headers: { Authorization: authorization, "Content-Type": "application/json", ...options?.headers },
  });
}
function post(body: unknown) {
  return call("", { method: "POST", body: JSON.stringify(body) });
}

test("authenticated session API on disposable D1", async (t) => {
  await t.test("requires authentication and starts with an empty database", async () => {
    const response = await fetch(endpoint);
    assert.equal(response.status, 401);
    assert.match(response.headers.get("www-authenticate") ?? "", /^Basic /);
    assert.deepEqual(await (await call()).json(), { runs: [] });
  });

  const ids: string[] = [];
  const uploads: string[] = [];
  await t.test("round-trips both summaries and every point", async () => {
    for (const [fixture, count] of [[run1, 294], [run2, 277]] as const) {
      const earliest = Date.now();
      const response = await post(fixture);
      assert.equal(response.status, 201);
      const { id } = await response.json();
      ids.push(id);
      assert.match(id, /^[1-9]\d*$/);
      assert.equal(response.headers.get("location"), "/api/sessions/" + id);
      const read = await call("/" + id);
      assert.equal(read.status, 200);
      assert.equal(read.headers.get("cache-control"), "no-store");
      const { uploaded_at, ...result } = await read.json();
      assert.equal(new Date(uploaded_at).toISOString(), uploaded_at);
      assert.ok(Date.parse(uploaded_at) >= earliest && Date.parse(uploaded_at) <= Date.now());
      uploads.push(uploaded_at);
      assert.equal(result.points.length, count);
      assert.deepEqual(result, {
        ...fixture, id,
        points: fixture.points.map((point) => ({ ...point, feedback_visible: null })),
      });
    }
  });

  await t.test("lists summaries by activity date and handles unknown IDs", async () => {
    const list = await call();
    assert.equal(list.status, 200);
    const expected = [run2, run1].map((run, index) => ({
      id: ids[1 - index], runner_id: run.runner_id, start_time: run.start_time, uploaded_at: uploads[1 - index],
      distance_m: run.distance_m, duration_s: run.duration_s, avg_cadence_spm: run.avg_cadence_spm,
    }));
    assert.deepEqual(await list.json(), { runs: expected });
    assert.equal((await call("/9007199254740991")).status, 404);
    assert.equal((await call("/invalid")).status, 400);
    assert.equal((await call("", { method: "DELETE" })).status, 405);
  });

  await t.test("preserves nulls, zero values, negative altitude and equal-time ordering", async () => {
    const points = [
      { elapsed_s: 0, altitude_m: -7.8, cadence_spm: 0, speed_mps: 0, feedback_visible: false },
      { elapsed_s: 0, altitude_m: 0, feedback_visible: true },
    ];
    const response = await post({ ...run1, avg_cadence_spm: null, avg_heart_rate: null, points });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const result = await (await call("/" + id)).json();
    assert.equal(result.avg_cadence_spm, null);
    assert.equal(result.avg_heart_rate, null);
    assert.equal(result.points[0].cadence_spm, 0);
    assert.equal(result.points[0].speed_mps, 0);
    assert.equal(result.points[1].cadence_spm, null);
    assert.deepEqual(result.points.map((point: { altitude_m: number }) => point.altitude_m), [-7.8, 0]);
    assert.deepEqual(result.points.map((point: { feedback_visible: number }) => point.feedback_visible), [0, 1]);
  });

  await t.test("rejects private fields and rolls back when a later point insert fails", async () => {
    const before = await (await call()).json();
    for (const field of ["name", "serial_number", "position_lat", "position_long", "uploaded_at"]) {
      assert.equal((await post({ ...run1, [field]: "private" })).status, 400);
      assert.equal((await post({ ...run1, points: [{ ...run1.points[0], [field]: "private" }] })).status, 400);
    }
    const points = run1.points.map((point, index) =>
      index === 250 ? { ...point, altitude_m: -123456 } : point);
    const failure = await post({ ...run1, points });
    assert.equal(failure.status, 500, "The disposable database must have the failure-injection trigger");
    assert.deepEqual(await failure.json(), { error: "Could not save or load runs" });
    assert.deepEqual(await (await call()).json(), before);
  });
});
