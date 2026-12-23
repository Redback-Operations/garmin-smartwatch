type SqlValue = string | number | null;
type Row = Record<string, SqlValue>;

interface Statement {
  bind(...values: SqlValue[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
}

interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
}

export type SessionContext = { request: Request; env: { DB?: Database } };

const summaryMetrics = ["distance_m", "avg_cadence_spm", "avg_heart_rate", "height_m", "body_mass_kg"];
const summaryColumns = ["runner_id", "device_model", "start_time", "duration_s", ...summaryMetrics];
const pointMetrics = [
  "cadence_spm", "speed_mps", "heart_rate", "distance_m", "altitude_m",
  "stride_length_m", "vertical_oscillation_cm", "ground_contact_ms",
];
const pointColumns = ["elapsed_s", ...pointMetrics, "feedback_visible"];
const maxBodyBytes = 2_000_000;
const maxPoints = 10_000;

export function json(body: unknown, status = 200, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json(body, { status, headers: responseHeaders });
}

export function methodNotAllowed(allow: string) {
  return json({ error: "Method not allowed" }, 405, { Allow: allow });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function allowedKeys(value: Record<string, unknown>, allowed: string[]) {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function nonnegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function metric(value: unknown, negativeAllowed = false): value is number | null | undefined {
  return value == null || (typeof value === "number" && Number.isFinite(value) &&
    (negativeAllowed || value >= 0));
}

function utcTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) return false;
  const iso = value.replace(" ", "T") + ".000Z";
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString() === iso;
}

function normalize(value: unknown): { summary: Row; points: Row[] } | null {
  if (!isObject(value) || !allowedKeys(value, [...summaryColumns, "points"])) return null;
  const { runner_id, device_model, start_time, duration_s, points } = value;
  if (
    typeof runner_id !== "string" || !/^[A-Za-z]{1,12}-?\d{1,16}$/.test(runner_id) ||
    typeof device_model !== "string" || !/^[A-Za-z0-9][A-Za-z0-9 _().+-]{0,63}$/.test(device_model) ||
    !utcTimestamp(start_time) || !nonnegativeInteger(duration_s) ||
    typeof value.distance_m !== "number" ||
    value.avg_cadence_spm === undefined || value.avg_heart_rate === undefined ||
    !summaryMetrics.every((key) => metric(value[key])) ||
    !Array.isArray(points) || points.length === 0 || points.length > maxPoints
  ) return null;

  const summary: Row = { runner_id, device_model, start_time, duration_s };
  for (const key of summaryMetrics) summary[key] = (value[key] as number | null | undefined) ?? null;

  const normalizedPoints: Row[] = [];
  let previousElapsed = 0;
  for (const point of points) {
    if (!isObject(point) || !allowedKeys(point, pointColumns) ||
      !nonnegativeInteger(point.elapsed_s) || point.elapsed_s < previousElapsed ||
      !pointMetrics.every((key) => metric(point[key], key === "altitude_m"))) return null;

    const feedback = point.feedback_visible;
    if (feedback != null && feedback !== true && feedback !== false && feedback !== 0 && feedback !== 1) {
      return null;
    }

    const row: Row = {
      elapsed_s: point.elapsed_s,
      feedback_visible: feedback == null ? null : Number(feedback),
    };
    for (const key of pointMetrics) row[key] = (point[key] as number | null | undefined) ?? null;
    normalizedPoints.push(row);
    previousElapsed = point.elapsed_s;
  }
  return { summary, points: normalizedPoints };
}

async function readBody(request: Request) {
  const length = Number(request.headers.get("Content-Length"));
  if (length > maxBodyBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

async function save(request: Request, db: Database) {
  const contentType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ error: "Expected application/json" }, 415);
  let value: unknown;
  try {
    const body = await readBody(request);
    if (body === null) return json({ error: "Request too large" }, 413);
    value = JSON.parse(body);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const run = normalize(value);
  if (!run) return json({ error: "Invalid run summary or points" }, 400);

  // Allocate the ID before the batch so all inserts can bind the same key.
  const [high, low] = crypto.getRandomValues(new Uint32Array(2));
  const id = 1 + (high & 0xfffff) * 2 ** 32 + low;
  const placeholders = summaryColumns.map(() => "?").join(", ");
  const statements = [
    db.prepare(`INSERT INTO runs (id, uploaded_at, ${summaryColumns.join(", ")}) VALUES (?, ?, ${placeholders})`)
      .bind(id, new Date().toISOString(), ...summaryColumns.map((column) => run.summary[column])),
  ];
  // Keep each bound JSON value small and preserve input order for equal elapsed times.
  const pointExpressions = pointColumns.map((column) => `json_extract(value, '$.${column}')`);
  const insertPoints = `INSERT INTO run_points (run_id, ${pointColumns.join(", ")})
    SELECT ?, ${pointExpressions.join(", ")} FROM json_each(?) ORDER BY key`;
  for (let offset = 0; offset < run.points.length; offset += 250) {
    statements.push(db.prepare(insertPoints).bind(id, JSON.stringify(run.points.slice(offset, offset + 250))));
  }
  await db.batch(statements);
  return json({ id: String(id) }, 201, { Location: `/api/sessions/${id}` });
}

export async function sessions({ request, env }: SessionContext) {
  if (request.method !== "GET" && request.method !== "POST") return methodNotAllowed("GET, POST");
  const db = env.DB;
  if (!db) return json({ error: "Database unavailable" }, 503);
  try {
    if (request.method === "POST") return await save(request, db);
    const { results } = await db.prepare(
      "SELECT CAST(id AS TEXT) AS id, runner_id, start_time, uploaded_at, distance_m, duration_s, avg_cadence_spm, avg_heart_rate " +
      "FROM runs ORDER BY start_time DESC, runs.id DESC",
    ).all<Row>();
    return json({ runs: results });
  } catch {
    return json({ error: "Could not save or load runs" }, 500);
  }
}

export async function session({ request, env }: SessionContext, rawId: unknown) {
  if (request.method !== "GET") return methodNotAllowed("GET");
  if (typeof rawId !== "string" || !/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(Number(rawId))) {
    return json({ error: "Invalid run ID" }, 400);
  }
  const db = env.DB;
  if (!db) return json({ error: "Database unavailable" }, 503);
  try {
    const id = Number(rawId);
    const run = await db.prepare(`SELECT uploaded_at, ${summaryColumns.join(", ")} FROM runs WHERE id = ?`)
      .bind(id).first<Row>();
    if (!run) return json({ error: "Run not found" }, 404);
    const { results: points } = await db.prepare(
      `SELECT ${pointColumns.join(", ")} FROM run_points WHERE run_id = ? ORDER BY elapsed_s, id`,
    ).bind(id).all<Row>();
    return json({ id: rawId, ...run, points });
  } catch {
    return json({ error: "Could not load run" }, 500);
  }
}
