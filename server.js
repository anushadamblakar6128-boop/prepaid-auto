// Smart Auto backend: runs on your own laptop. No API keys and no extra packages.
import http from "node:http";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { randomBytes, randomInt, scryptSync, createHmac, timingSafeEqual } from "node:crypto";
import { networkInterfaces } from "node:os";
import https from "node:https";
import { join, normalize, extname, sep } from "node:path";
import { PLACES, RATES, fare, findDriver, nearby, average, isNight, today, stats, current, otpLeft } from "./src/rules.js";
import { routeKm, isPoint } from "./src/geo.js";

const ROOT = import.meta.dirname, DIST = join(ROOT, "dist");
const FILE = process.env.DATA_FILE || join(ROOT, "server-data.json");
const PORT = +process.env.PORT || 3000;
const STAFF = ["police", "staff1", "staff2", "staff3"];

const db = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8"))
  : { secret: randomBytes(32).toString("hex"), users: [], drivers: [], rides: [], rates: RATES, fee0: true, places: PLACES, alerts: [] };
// Earlier versions added a ₹2 fee by default; remove it once
if (!db.fee0) { if (db.rates.fee === 2) db.rates.fee = 0; db.fee0 = true; }
// With PGPASSWORD set, data also goes to PostgreSQL. Without it, the JSON file works as before.
const store = process.env.PGPASSWORD ? await (await import("./database.js")).connect(db) : null;
console.log(store ? "Saving to PostgreSQL" : "Saving to server-data.json (no database password set)");
const save = () => { writeFileSync(FILE + ".tmp", JSON.stringify(db)); renameSync(FILE + ".tmp", FILE); store?.(db); };
const sessions = new Map(), failures = new Map();

class Refused extends Error {}
const need = (ok, message = "Not allowed") => { if (!ok) throw new Refused(message); };
const text = (value, max = 80) => String(value ?? "").trim().slice(0, max);
const hash = (password, salt) => scryptSync(password, salt, 32).toString("hex");
const sign = ride => createHmac("sha256", db.secret).update([ride.id, ride.reg, ride.auto, ride.to, ride.fare].join("|")).digest("hex").slice(0, 32);
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const online = () => db.users.filter(u => u.role === "driver" && u.active).map(u => u.reg);

function addDriver(body) {
  const name = text(body.name), auto = text(body.auto, 20).toUpperCase(), licence = text(body.licence, 30).toUpperCase(), expiry = text(body.expiry, 10);
  need(name && auto && licence && /^\d{4}-\d\d-\d\d$/.test(expiry), "Enter auto number, licence number and expiry");
  need(expiry >= today(), "This licence has expired");
  need(!db.drivers.some(d => d.auto === auto || d.licence === licence), "Auto or licence already registered");
  const reg = "DRV-" + (101 + db.drivers.length);
  db.drivers.push({ reg, name, auto, licence, expiry, on: false, night: false });
  return reg;
}

function register(body, me) {
  const setup = !db.users.some(u => u.role === "super");
  const role = setup ? "super" : body.role;
  need(setup || ["passenger", "driver"].includes(role) || (me?.role === "super" && STAFF.includes(role)));
  const name = text(body.name), phone = text(body.phone, 10), password = String(body.password ?? "");
  need(name, "Enter a name");
  need(/^\d{10}$/.test(phone), "Enter a 10 digit phone number");
  need(password.length >= 8 && password.length <= 100, "Password needs at least 8 characters");
  need(!db.users.some(u => u.phone === phone), "This phone number is already registered");
  const salt = randomBytes(16).toString("hex");
  const reg = role === "driver" ? addDriver(body) : undefined;
  db.users.push({ name, phone, role, reg, salt, hash: hash(password, salt), active: true });
}

function login(body) {
  const phone = text(body.phone, 10), tries = failures.get(phone);
  need(!tries || tries.count < 5 || Date.now() - tries.time > 60000, "Too many tries. Wait one minute.");
  const user = db.users.find(u => u.phone === phone);
  if (!user || !same(user.hash, hash(String(body.password ?? ""), user.salt))) {
    failures.set(phone, { count: (tries && tries.count < 5 ? tries.count : 0) + 1, time: Date.now() });
    need(false, "Wrong phone number or password");
  }
  need(user.active, "This account is disabled");
  failures.delete(phone);
  const token = randomBytes(32).toString("hex");
  sessions.set(token, phone);
  return { token };
}

// Every change is checked here, so a browser cannot give itself another role's powers
const actions = {
  async book(me, { a, b, to, method, shift: chosen }) {
    need(me.role === "passenger");
    need(isPoint(a) && isPoint(b), "Choose pickup and destination");
    const { km } = await routeKm(a, b);
    need(km >= 0.1 && km <= 10, "Choose places between 0.1 and 10 km apart");
    // Checked after the distance lookup, so two quick taps cannot book twice
    need(!db.rides.some(r => r.phone === me.phone && !r.rating), "Finish and rate your current ride first");
    const shift = ["day", "night"].includes(chosen) ? chosen : isNight() ? "night" : "day";
    const driver = findDriver(db, shift, online(), a);
    need(driver, "No driver is free");
    db.rides.push({
      id: "R" + Date.now(), reg: driver.reg, driver: driver.name, auto: driver.auto, a, b, km, to: text(to, 120),
      fare: fare(km, shift, db.rates), method: method === "UPI" ? "UPI" : "Cash", otp: String(randomInt(1000, 10000)), otpAt: Date.now(), tries: 0,
      phone: me.phone, passenger: me.name, status: "booked"
    });
  },
  ride(me, { id, change }) {
    const ride = db.rides.find(r => r.id === id);
    need(ride);
    const officer = ["police", "super"].includes(me.role);
    const at = me.role === "driver" && ride.reg === me.reg ? "atD" : me.role === "passenger" && ride.phone === me.phone ? "atP" : null;
    if (at && change[at]) {
      if (ride.status !== "completed" && isPoint(change[at])) ride[at] = change[at];
    } else if (me.role === "driver" && ride.reg === me.reg && (change.accepted || change.declined)) {
      need(ride.status === "booked" && !ride.accepted);
      if (change.declined) db.rides.splice(db.rides.indexOf(ride), 1);
      else Object.assign(ride, { accepted: true, otpAt: Date.now() });
    } else if (me.role === "driver" && ride.reg === me.reg && change.arrived) {
      need(ride.status === "booked" && ride.accepted);
      ride.arrived = true;
    } else if (me.role === "driver" && ride.reg === me.reg && change.status) {
      const next = { booked: "started", started: "completed" }[ride.status];
      need(next && change.status === next);
      if (next === "started") {
        need(ride.accepted, "Accept the ride first");
        need(ride.tries < 5, "Too many wrong OTPs. Contact the office.");
        need(otpLeft(ride) > 0, "OTP expired. Ask the passenger for the new one.");
        if (change.otp !== ride.otp) { ride.tries++; save(); need(false, "Wrong OTP"); }
      }
      ride.status = next;
      if (next === "completed") { delete ride.atP; delete ride.atD; }
    } else if (me.role === "driver" && ride.reg === me.reg && change.driverRating) {
      need(ride.status === "completed" && !ride.driverRating && [1, 2, 3, 4, 5].includes(change.driverRating));
      Object.assign(ride, { driverRating: change.driverRating, driverNote: text(change.driverNote, 500) });
    } else if (me.role === "passenger" && ride.phone === me.phone) {
      need(ride.status === "completed" && !ride.rating && [1, 2, 3, 4, 5].includes(change.rating));
      Object.assign(ride, { rating: change.rating, complaint: text(change.complaint, 500), category: text(change.category, 40) });
    } else if (change.inspected && ["staff3", "super"].includes(me.role)) {
      need(ride.complaint && !ride.outcome);
      Object.assign(ride, { inspected: true, note: text(change.note, 500) });
    } else if (change.challan && officer) {
      need(ride.complaint && !ride.outcome);
      ride.challan = true;
    } else if (change.outcome && officer) {
      need(ride.complaint && !ride.outcome && ["Challan issued", "Closed without challan"].includes(change.outcome));
      need(change.outcome !== "Challan issued" || ride.challan);
      ride.outcome = change.outcome;
    } else need(false);
  },
  record(me, { record: r }) {
    const kind = { driver: "vehicle", passenger: "grievance", police: "violation", super: "violation" }[me.role];
    const photo = String(r.photo || "");
    need(kind && text(r.text, 500) && (!photo || (photo.startsWith("data:image/jpeg;base64,") && photo.length < 200000)), "Check the form and photo");
    db.records ||= [];
    const auto = kind === "vehicle" ? db.drivers.find(d => d.reg === me.reg)?.auto : text(r.auto, 20).toUpperCase();
    if (kind === "vehicle") db.records = db.records.filter(x => x.kind !== "vehicle" || x.reg !== me.reg);
    db.records.push({ id: text(r.id, 30), kind, auto, reg: db.drivers.find(d => d.auto === auto)?.reg, type: text(r.type, 40), text: text(r.text, 500), photo,
      by: me.name, phone: me.phone, status: kind === "violation" ? "Recorded" : "Submitted", time: new Date().toLocaleString("en-IN") });
  },
  recordStatus(me, { id, status }) {
    const record = (db.records || []).find(x => x.id === id && x.kind === "grievance");
    need(record && ["police", "super", "staff3"].includes(me.role) && ["Acknowledged", "Resolved"].includes(status));
    record.status = status;
  },
  driver(me, { reg, change }) {
    const driver = db.drivers.find(d => d.reg === reg);
    need(driver);
    for (const [key, value] of Object.entries(change)) {
      const staff = role => [role, "super"].includes(me.role);
      if (key === "photo" || key === "autoPhoto") {
        need(me.role === "driver" && me.reg === reg && String(value).startsWith("data:image/jpeg;base64,") && value.length < 200000);
        Object.assign(driver, { [key]: value, on: false });
      } else if (key === "loc") {
        need(me.role === "driver" && me.reg === reg && isPoint(value));
        Object.assign(driver, { loc: value, locAt: Date.now() });
      } else if (key === "locAt") {
        continue;
      } else if (key === "on") {
        if (me.role === "driver" && me.reg === reg && value === false) continue;
        need(staff("staff1") || me.role === "police");
        driver.on = value === true;
        if (driver.on) driver.suspended = false;
      } else if (key === "suspended") {
        need(staff("staff1") || me.role === "police");
        driver.suspended = value === true;
        if (driver.suspended) driver.on = false;
      } else if (key === "off") {
        need(me.role === "driver" && me.reg === reg);
        driver.off = value === true;
      } else if (key === "expiry") {
        need(staff("staff1") && /^\d{4}-\d\d-\d\d$/.test(value));
        driver.expiry = value;
      } else if (key === "night") {
        need(staff("staff2"));
        driver.night = value === true;
      } else if (key === "permit" || key === "permitExpiry") {
        need(staff("staff2"));
        driver[key] = text(value, 30);
      } else need(false);
    }
  },
  addDriver(me, { driver }) {
    need(["staff1", "super"].includes(me.role));
    addDriver(driver);
  },
  rates(me, { rates }) {
    const { rate, fee, night, min = 40 } = rates;
    need(["staff2", "super"].includes(me.role) && rate > 0 && fee >= 0 && night >= 1 && min >= 0);
    db.rates = { min: +min, rate: +rate, fee: +fee, night: +night };
  },
  places(me, { places }) {
    need(["staff2", "super"].includes(me.role) && Array.isArray(places) && places.length > 0 && places.length <= 100);
    need(places.every(p => text(p[0], 60) && p[1] > 0));
    db.places = places.map(p => [text(p[0], 60), +p[1]]);
  },
  alert(me, { alert }) {
    need(["passenger", "driver"].includes(me.role));
    const ride = db.rides.find(r => r.id === alert.ride && (r.phone === me.phone || r.reg === me.reg));
    db.alerts.push({ id: text(alert.id, 30), by: me.name, phone: me.phone, ride: ride?.id, auto: ride?.auto, time: new Date().toLocaleString("en-IN") });
    db.alerts = db.alerts.slice(-200);
  },
  alertChange(me, { id, change }) {
    const alert = db.alerts.find(a => a.id === id);
    need(alert);
    if (change.at && alert.phone === me.phone) alert.at = text(change.at, 50);
    else if (change.handled && ["police", "super"].includes(me.role)) alert.handled = true;
    else need(false);
  },
  active(me, { phone, active }) {
    need(me.role === "super");
    const user = db.users.find(u => u.phone === phone);
    need(user && user.role !== "super");
    user.active = active === true;
  }
};

// Each role receives only the information it needs
function state(me) {
  const base = { hasSuper: db.users.some(u => u.role === "super"), stats: stats(db), rates: db.rates, places: db.places,
    registry: db.drivers.map(({ reg, name, auto, expiry, permitExpiry, on, suspended }) => ({ reg, name, auto, expiry, permitExpiry, on, suspended })) };
  if (!me) return { ...base, me: null, users: [], drivers: [], rides: [], alerts: [] };
  const rider = me.role === "passenger", driver = me.role === "driver", officer = ["police", "super"].includes(me.role);
  // An OTP lasts one minute; the passenger's screen then receives a new one
  if (rider) for (const r of db.rides) if (r.phone === me.phone && r.status === "booked" && !otpLeft(r)) {
    Object.assign(r, { otp: String(randomInt(1000, 10000)), otpAt: Date.now() });
    save();
  }
  const rides = (rider ? db.rides.filter(r => r.phone === me.phone)
    : driver ? db.rides.filter(r => r.reg === me.reg)
    : officer ? db.rides : me.role === "staff3" ? db.rides.filter(r => r.complaint || r.driverNote) : [])
    .map(({ otp, tries, ...r }) => {
      const stars = { driverStars: average(db.rides, "reg", r.reg, "rating"), passengerStars: average(db.rides, "phone", r.phone, "driverRating") };
      // Neither side sees what the other wrote about them, only the average rating
      if (rider) { const { driverRating, driverNote, ...own } = r; return { ...own, ...stars, otp, otpLeft: otpLeft(r), sig: sign(r) }; }
      if (driver) { const { rating, complaint, note, inspected, challan, outcome, ...own } = r; return { ...own, ...stars, sig: sign(r) }; }
      return { ...r, ...stars };
    });
  const records = (db.records || []).filter(r => officer || (rider ? r.phone === me.phone : driver ? r.reg === me.reg && r.kind !== "grievance" : me.role === "staff3" ? r.kind === "grievance" : me.role === "staff1" && r.kind === "vehicle"));
  Object.assign(base, { records, audit: officer ? (db.audit || []).slice(-30) : [] });
  const drivers = rider
    ? db.drivers.filter(d => rides.some(r => r.reg === d.reg && !r.rating)).map(d => ({ reg: d.reg, name: d.name, auto: d.auto, photo: d.photo, autoPhoto: d.autoPhoto, licence: d.licence, expiry: d.expiry, verified: d.on && current(d) }))
    : driver ? db.drivers.filter(d => d.reg === me.reg) : me.role === "staff3" ? [] : db.drivers;
  const publicUser = ({ name, phone, role, reg, active }) => ({ name, phone, role, reg, active });
  return {
    ...base, me: publicUser(me), users: me.role === "super" ? db.users.map(publicUser) : [], drivers, rides,
    alerts: officer ? db.alerts : [],
    free: rider ? { day: !!findDriver(db, "day", online()), night: !!findDriver(db, "night", online()) } : undefined,
    nearby: rider ? { day: nearby(db, "day", online()), night: nearby(db, "night", online()) } : undefined
  };
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };

// Phones only share GPS over HTTPS, so use a certificate if one has been made
const tls = existsSync(join(ROOT, "key.pem")) && existsSync(join(ROOT, "cert.pem"))
  ? { key: readFileSync(join(ROOT, "key.pem")), cert: readFileSync(join(ROOT, "cert.pem")) } : null;
const scheme = tls ? "https" : "http";

const handle = async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(body));
  };
  try {
    const url = new URL(req.url, "http://local");
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const me = db.users.find(u => u.active && u.phone === sessions.get(token));

    if (req.method === "POST") {
      need(req.headers["content-type"] === "application/json");
      let raw = "";
      for await (const chunk of req) { raw += chunk; need(raw.length < 300000, "That file is too large"); }
      const body = JSON.parse(raw);
      let result = {};
      if (url.pathname === "/api/register") register(body, me);
      else if (url.pathname === "/api/login") result = login(body);
      else if (url.pathname === "/api/logout") sessions.delete(token);
      else {
        need(url.pathname === "/api/action" && Object.hasOwn(actions, body.type));
        need(me, "Please log in again");
        await actions[body.type](me, body);
        if (!["passenger", "driver"].includes(me.role)) {
          const detail = JSON.stringify(body, (k, v) => (String(v).startsWith("data:") ? "photo" : v)).slice(0, 160);
          db.audit = [...(db.audit || []), { time: new Date().toLocaleString("en-IN"), by: me.name, role: me.role, detail }].slice(-500);
        }
      }
      save();
      return send(200, result);
    }
    if (url.pathname === "/api/state") return send(200, state(me));
    if (url.pathname === "/api/verify") {
      const ride = db.rides.find(r => r.id === url.searchParams.get("id"));
      if (!ride || !same(sign(ride), url.searchParams.get("sig") || "")) return send(200, { valid: false });
      const { id, driver, reg, auto, to, fare: price, status } = ride;
      return send(200, { valid: true, ride: { id, driver, reg, auto, to, fare: price, status } });
    }

    const path = join(DIST, normalize(url.pathname === "/" ? "index.html" : url.pathname));
    if (!path.startsWith(DIST + sep) || !existsSync(path)) { res.writeHead(404); return res.end("Not found"); }
    let body = readFileSync(path);
    if (path.endsWith("index.html")) body = body.toString().replace("<head>", "<head><script>window.SERVER=true</script>");
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch (err) {
    if (!(err instanceof Refused)) console.error(err.message);
    send(400, { error: err instanceof Refused ? err.message : "Something went wrong" });
  }
};

const server = tls ? https.createServer(tls, handle) : http.createServer(handle);
server.listen(PORT, () => {
  if (!existsSync(join(DIST, "index.html"))) console.log("Run 'npm run build' first.");
  console.log(`\nSmart Auto is running. Keep this window open.\nOn this laptop:  ${scheme}://localhost:${PORT}`);
  for (const list of Object.values(networkInterfaces()))
    for (const n of list) if (n.family === "IPv4" && !n.internal) console.log(`On phones (same Wi-Fi):  ${scheme}://${n.address}:${PORT}`);
});
