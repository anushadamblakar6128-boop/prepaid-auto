import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { current, today } from "../rules.js";

const SITE = "https://anushadamblakar6128-boop.github.io/prepaid-auto/";
const STANDS = ["KSRTC Bus Stand", "Town Railway Station", "McGann Hospital", "Gopi Circle"];
export const CATEGORIES = ["Overcharging", "Refusal of service", "Driver misconduct", "Unsafe driving", "Other"];
export const statusOf = d => !d ? "Not registered" : d.suspended ? "Suspended" : !current(d) ? "Expired" : !d.on ? "Not approved" : "Active";

export function DriverQR({ d }) {
  const text = `Driver: ${d.name} (${d.reg})\nVehicle: ${d.auto}\nLicence: ${d.licence}, valid to ${d.expiry}\nPermit: ${d.permit || "Not recorded"}\nStatus on ${today()}: ${statusOf(d)}`;
  return (
    <>
      <h3>Driver and vehicle QR code</h3>
      <div className="qr"><QRCodeSVG value={SITE + "#driver=" + encodeURIComponent(text)} /></div>
    </>
  );
}

export function PublicInfo({ drivers }) {
  const [query, setQuery] = useState("");
  const clean = s => (s || "").replace(/\s/g, "").toUpperCase();
  const d = drivers.find(x => clean(x.auto) === clean(query) || clean(x.reg) === clean(query));
  return (
    <>
      <section>
        <h2>Verify an auto</h2>
        <input placeholder="Auto number or driver ID" aria-label="Auto number or driver ID" value={query} onChange={e => setQuery(e.target.value)} />
        {query.trim() && <p role="status"><b>{statusOf(d)}</b>{d && <><br />{d.name}, {d.reg}, {d.auto}<br />Licence valid to {d.expiry}</>}</p>}
        {d?.photo && <div className="photos"><img src={d.photo} alt="Driver" /></div>}
      </section>
      <section>
        <h2>Auto stands (sample list)</h2>
        {STANDS.map(s => <p key={s}><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s + " Shivamogga")} target="_blank" rel="noreferrer">{s}</a></p>)}
      </section>
    </>
  );
}

export function Reports({ drivers, rides }) {
  const sum = list => list.reduce((n, r) => n + (r.fare || 0), 0);
  const download = () => {
    const cell = v => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [["Trip", "Driver ID", "Auto", "Destination", "Km", "Shift", "Fare", "Status", "Rating", "Category", "Complaint"],
      ...rides.map(r => [r.id, r.reg, r.auto, r.to, r.km, r.shift, r.fare, r.status, r.rating, r.category, r.complaint])];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(x => x.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    link.download = `smart-auto-report-${today()}.csv`;
    link.click();
  };
  return (
    <section>
      <h2>Reports</h2>
      <p>Trips: {rides.length}, completed: {rides.filter(r => r.status === "completed").length}, total fare: ₹{sum(rides)}, complaints: {rides.filter(r => r.complaint).length}</p>
      {drivers.map(d => {
        const mine = rides.filter(r => r.reg === d.reg), bad = mine.filter(r => r.complaint).length;
        return mine.length > 0 && <p key={d.reg}>{d.name} ({d.auto}): {mine.length} trips, ₹{sum(mine)}, {bad} complaints{bad > 1 && <b> (repeated)</b>}</p>;
      })}
      <button type="button" onClick={download}>Download report (CSV)</button>
    </section>
  );
}
