export const PLACES = [["Bus stand", 3], ["Railway station", 5], ["City hospital", 7], ["College", 10]];
export const RATE = 40, GOVT_FEE = 2, NIGHT = 1.25;

export const fare = (km, shift) => Math.round(km * RATE * (shift === "night" ? NIGHT : 1)) + GOVT_FEE;

export const findDriver = (data, shift) =>
  data.drivers.find(d => d.on && new Date(d.expiry) >= new Date() && (shift === "day" || d.night) &&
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