import { straightKm } from "./geo.js";

export const PLACES = [["Bus stand", 3], ["Railway station", 5], ["City hospital", 7], ["College", 10]];
export const RATES = { rate: 40, fee: 0, night: 1.25 };

export const OTP_LIFE = 60000;
export const otpLeft = r => Math.max(0, Math.ceil(((r.otpAt || 0) + OTP_LIFE - Date.now()) / 1000));

export const isNight = (date = new Date()) => date.getHours() >= 22 || date.getHours() < 6;

export const fare = (km, shift, r = RATES) => Math.round(Math.max(km * r.rate, r.min ?? 40) * (shift === "night" ? r.night : 1));

// Local calendar date as YYYY-MM-DD, so a document stays valid for its whole last day
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const current = d => !d.suspended && d.expiry >= today() && (!d.permitExpiry || d.permitExpiry >= today());

export const complaintStatus = r => r.outcome || (r.challan ? "Challan requested" : r.inspected ? "Inspected" : "Waiting for inspection");

export const freeDrivers = (data, shift, online) =>
  data.drivers.filter(d => online.includes(d.reg) && d.on && !d.off && current(d) && (shift === "day" || d.night) &&
    !data.rides.some(r => r.reg === d.reg && r.status !== "completed"));

// A position older than 30 minutes is not trusted
export const position = d => (d.loc && Date.now() - d.locAt < 1800000 ? d.loc : null);

// The nearest free driver to the pickup; drivers not sharing a location come last
export function findDriver(data, shift, online, from) {
  const away = d => (from && position(d) ? straightKm(from, position(d)) : Infinity);
  return freeDrivers(data, shift, online).sort((x, y) => (away(x) === away(y) ? 0 : away(x) - away(y)))[0];
}

export const nearby = (data, shift, online) =>
  freeDrivers(data, shift, online).map(position).filter(Boolean).map(p => p.map(n => Math.round(n * 1000) / 1000));

export function average(rides, key, value, field) {
  const list = rides.filter(r => r[key] === value && r[field]);
  return list.length ? (list.reduce((s, r) => s + r[field], 0) / list.length).toFixed(1) : null;
}

export function stats(data) {
  const done = data.rides.filter(r => r.status === "completed");
  const rated = done.filter(r => r.rating);
  return {
    reg: data.drivers.length,
    en: data.drivers.filter(d => d.on).length,
    rides: done.length,
    val: "₹" + done.reduce((s, r) => s + r.fare, 0).toLocaleString("en-IN"),
    avg: rated.length ? (rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) + " ★" : "0"
  };
}