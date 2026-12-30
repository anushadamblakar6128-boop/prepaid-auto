// PostgreSQL storage for server.js. The browser-only website never loads this file.
import pg from "pg";

const TABLES = {
  users: ["phone", "name", "role", "reg", "active"],
  drivers: ["reg", "name", "auto", "licence", "expiry", "on", "permit"],
  rides: ["id", "phone", "passenger", "reg", "to", "km", "fare", "status", "rating", "complaint", "category"],
  alerts: ["id", "by", "phone", "time"],
  records: ["id", "kind", "reg", "type", "status", "by", "time"],
  audit: ["time", "by", "role", "detail"]
};

export async function connect(seed) {
  const client = new pg.Client({ user: process.env.PGUSER || "postgres", host: process.env.PGHOST || "localhost" });
  await client.connect();
  client.on("error", e => console.error("Database connection lost:", e.message));
  await client.query("create table if not exists settings (id int primary key, data jsonb not null)");
  for (const [table, fields] of Object.entries(TABLES)) {
    const columns = fields.map(f => `"${f}" text generated always as (data->>'${f}') stored`).join(", ");
    await client.query(`create table if not exists ${table} (position int primary key, data jsonb not null, ${columns})`);
  }

  let queue = Promise.resolve();
  const write = db => {
    const copy = structuredClone(db);
    queue = queue.then(async () => {
      const { users, drivers, rides, alerts, records, audit, ...settings } = copy;
      await client.query("begin");
      await client.query("insert into settings values (1, $1) on conflict (id) do update set data = $1", [JSON.stringify(settings)]);
      for (const table of Object.keys(TABLES)) {
        await client.query(`delete from ${table}`);
        for (const [i, row] of (copy[table] || []).entries())
          await client.query(`insert into ${table} (position, data) values ($1, $2)`, [i, JSON.stringify(row)]);
      }
      await client.query("commit");
    }).catch(async e => {
      console.error("Database save failed:", e.message);
      await client.query("rollback").catch(() => {});
    });
    return queue;
  };

  // First run: copy what the JSON file already holds. Later runs: the database wins.
  const saved = (await client.query("select data from settings where id = 1")).rows[0];
  if (!saved) await write(seed);
  else {
    Object.assign(seed, saved.data);
    for (const table of Object.keys(TABLES))
      seed[table] = (await client.query(`select data from ${table} order by position`)).rows.map(r => r.data);
  }
  return write;
}
