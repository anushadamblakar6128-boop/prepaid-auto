import { useState } from "react";
import { shrink } from "../photo.js";
import { CATEGORIES } from "./Extras.jsx";

const VEHICLES = ["Passenger auto (petrol)", "Passenger auto (LPG/CNG)", "Electric auto"];
const VIOLATIONS = ["Overcharging", "Unauthorised operation", "Permit condition"];
const BLANK = { auto: "", type: "", text: "", photo: "" };

export default function Compliance({ store, user }) {
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState("");
  const all = store.data.records || [];
  const driver = user.role === "driver", passenger = user.role === "passenger";
  const officer = ["police", "super"].includes(user.role);
  const me = store.data.drivers.find(d => d.reg === user.reg);
  const shown = passenger ? all.filter(r => r.phone === user.phone) : driver ? all.filter(r => r.reg === user.reg && r.kind !== "grievance") : all;
  const types = driver ? VEHICLES : officer ? VIOLATIONS : [...CATEGORIES, "Details mismatch"];
  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const pick = async e => {
    try { setForm({ ...form, photo: await shrink(e.target.files[0], 600) }); setError(""); }
    catch { setError("Choose a photo file"); }
  };
  const save = () => {
    const auto = driver ? me.auto : form.auto.trim().toUpperCase();
    const reg = driver ? me.reg : store.data.drivers.find(d => d.auto === auto)?.reg;
    store.addRecord({
      id: (driver ? "V-" : officer ? "VL-" : "G-") + Date.now(), kind: driver ? "vehicle" : officer ? "violation" : "grievance",
      auto, reg, type: form.type || types[0], text: form.text.trim(), photo: form.photo,
      by: user.name, phone: user.phone, status: officer ? "Recorded" : "Submitted", time: new Date().toLocaleString("en-IN")
    });
    setForm(BLANK);
  };

  return (
    <section>
      <h2>{driver ? "Vehicle and documents" : officer ? "Violations and grievances" : passenger ? "Grievance portal" : "Records"}</h2>
      {driver && me && <label><input type="checkbox" checked={!me.off} onChange={e => store.setDriver(me.reg, { off: !e.target.checked })} />Available for rides</label>}
      {(passenger || officer || (driver && me)) && (
        <>
          {!driver && <input placeholder="Auto number" aria-label="Auto number" value={form.auto} onChange={set("auto")} />}
          <select aria-label="Type" value={form.type} onChange={set("type")}>{types.map(x => <option key={x}>{x}</option>)}</select>
          <textarea placeholder={driver ? "RC and insurance numbers, valid-until dates" : officer ? "Action taken and officer remarks" : "What happened?"} value={form.text} onChange={set("text")} />
          <label className="field">{driver ? "Upload licence or RC document photo" : "Photo (optional)"}<input type="file" accept="image/*" onChange={pick} /></label>
          {error && <p role="alert">{error}</p>}
          <button type="button" disabled={driver ? !form.photo || !form.text.trim() : !form.text.trim()} onClick={save}>Save</button>
        </>
      )}
      {[...shown].reverse().map(r => (
        <div key={r.id} className="item">
          <p><b>{r.id}</b> {r.type}, {r.auto}<br />{r.text}<br />{r.status}, {r.by}, {r.time}</p>
          {r.photo && <div className="photos"><img src={r.photo} alt="Uploaded proof" /></div>}
          {r.kind === "grievance" && r.status !== "Resolved" && (officer || user.role === "staff3") && (
            <button type="button" onClick={() => store.setRecord(r.id, r.status === "Submitted" ? "Acknowledged" : "Resolved")}>{r.status === "Submitted" ? "Acknowledge" : "Mark resolved"}</button>
          )}
        </div>
      ))}
      {officer && store.data.audit?.length > 0 && (
        <>
          <h3>Audit trail (includes fare changes)</h3>
          {[...store.data.audit].reverse().slice(0, 30).map((a, i) => <p key={i} className="small">{a.time}: {a.by} ({a.role}), {a.detail}</p>)}
        </>
      )}
    </section>
  );
}
