export const PLACES = [["Bus stand", 3], ["Railway station", 5], ["City hospital", 7], ["College", 10]];
export const RATES = { rate: 40, fee: 2, night: 1.25 };

export const isNight = (date = new Date()) => date.getHours() >= 22 || date.getHours() < 6;

export const fare = (km, shift, r = RATES) => Math.round(km * r.rate * (shift === "night" ? r.night : 1)) + r.fee;

// Local calendar date as YYYY-MM-DD, so a document stays valid for its whole last day
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const current = d => d.expiry >= today() && (!d.permitExpiry || d.permitExpiry >= today());

export const complaintStatus = r => r.outcome || (r.challan ? "Challan requested" : r.inspected ? "Inspected" : "Waiting for inspection");

export const findDriver = (data, shift, online) =>
  data.drivers.find(d => online.includes(d.reg) && d.on && current(d) && (shift === "day" || d.night) &&
    !data.rides.some(r => r.reg === d.reg && r.status !== "completed"));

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