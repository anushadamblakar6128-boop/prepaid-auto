import { useState } from "react";
import { Reports } from "./Extras.jsx";
import Accounts from "./Accounts.jsx";
import Fares from "./Fares.jsx";
import MapView from "./MapView.jsx";
import { pins } from "./Live.jsx";
import { complaintStatus } from "../rules.js";
import { Photos, Expiry } from "./Common.jsx";

const EMPTY = { name: "", auto: "", licence: "", expiry: "" };
const CAN = {
  police: ["sos", "verify", "complaints", "challan"],
  staff1: ["add", "verify"],
  staff2: ["permits", "fares"],
  staff3: ["complaints", "inspect"],
  super: ["sos", "accounts", "add", "verify", "permits", "fares", "complaints", "challan", "inspect"]
};

export default function Admin({ store, t, auth, role }) {
  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState({});
  const { drivers, rides } = store.data;
  const can = name => CAN[role].includes(name);
  const taken = drivers.some(d => d.auto === form.auto.trim().toUpperCase() || d.licence === form.licence.trim().toUpperCase());
  const ready = Object.values(form).every(v => v.trim()) && !taken;
  const toggles = [can("verify") && ["on", "enabled"], can("verify") && ["suspended", "Suspended"], can("permits") && ["night", "pass"]].filter(Boolean);
  const complaints = rides.filter(r => r.complaint || r.driverNote);

  const add = () => {
    store.addDriver({
      reg: "DRV-" + (101 + drivers.length), name: form.name.trim(), auto: form.auto.trim().toUpperCase(),
      licence: form.licence.trim().toUpperCase(), expiry: form.expiry, on: false, night: false
    });
    setForm(EMPTY);
  };

  return (
    <>
      {can("accounts") && <Accounts auth={auth} t={t} />}
      {can("sos") && (
        <section>
          <h2>{t("Live rides")}</h2>
          {rides.filter(r => r.status !== "completed" && r.a).map(r => (
            <div key={r.id} className="item">
              <p>{r.passenger} ({r.phone}), {r.driver}, {r.auto}</p>
              <MapView markers={pins(r, t)} />
            </div>
          ))}
          {!rides.some(r => r.status !== "completed" && r.a) && <p>{t("No rides yet")}</p>}
        </section>
      )}
      {can("sos") && (
        <section>
          <h2>{t("SOS alerts")}</h2>
          {store.data.alerts.length === 0 && <p>{t("No alerts")}</p>}
          {[...store.data.alerts].reverse().map(a => (
            <div key={a.id} className="item">
              <p className={a.handled ? "" : "bad"}>{a.time}<br />{a.by}, <a href={"tel:" + a.phone}>{a.phone}</a>{a.auto ? `, ${a.auto}` : ""}</p>
              {a.at && <a href={"https://maps.google.com/?q=" + a.at} target="_blank" rel="noreferrer">{t("Open location")}</a>}
              <button disabled={a.handled} onClick={() => store.setAlert(a.id, { handled: true })}>{t(a.handled ? "Handled" : "Mark handled")}</button>
            </div>
          ))}
        </section>
      )}
      {can("sos") && <Reports drivers={drivers} rides={rides} />}
      {can("fares") && <Fares store={store} t={t} />}
      {can("add") && (
        <section>
          <h2>{t("add")}</h2>
          {Object.keys(EMPTY).map(key => (
            <input key={key} type={key === "expiry" ? "date" : "text"} placeholder={t(key)} aria-label={t(key)}
              value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
          ))}
          <button disabled={!ready} onClick={add}>{t("add")}</button>
          {taken && <p role="alert">{t("taken")}</p>}
        </section>
      )}
      {toggles.length > 0 && (
        <section>
          <h2>{t("driver")}</h2>
          {drivers.map(d => (
            <div key={d.reg} data-reg={d.reg}>
              <p>{d.name}, {d.reg}, {d.auto}<br />{d.licence}</p>
              <Photos driver={d} t={t} />
              <Expiry date={d.expiry} label="expiry" t={t} />
              <Expiry date={d.permitExpiry} label="Permit expiry" t={t} />
              {can("add") && (
                <label className="field">{t("Renew licence expiry")}
                  <input type="date" value={d.expiry} onChange={e => e.target.value && store.setDriver(d.reg, { expiry: e.target.value })} />
                </label>
              )}
              {can("permits") && (
                <>
                  <label className="field">{t("Permit number")}
                    <input value={d.permit || ""} onChange={e => store.setDriver(d.reg, { permit: e.target.value.toUpperCase() })} />
                  </label>
                  <label className="field">{t("Permit expiry")}
                    <input type="date" value={d.permitExpiry || ""} onChange={e => store.setDriver(d.reg, { permitExpiry: e.target.value })} />
                  </label>
                </>
              )}
              {toggles.map(([key, label]) => (
                <label key={key}>
                  <input type="checkbox" checked={!!d[key]} onChange={e => store.setDriver(d.reg, { [key]: e.target.checked, ...(e.target.checked && key === "on" ? { suspended: false } : {}), ...(e.target.checked && key === "suspended" ? { on: false } : {}) })} />
                  {t(label)}
                </label>
              ))}
            </div>
          ))}
        </section>
      )}
      {can("complaints") && (
        <section>
          <h2>{t("Complaints")}</h2>
          {complaints.length === 0 && <p>{t("No complaints")}</p>}
          {complaints.map(r => (
            <div key={r.id} className="item">
              <p>{r.complaint && <><b>C-{r.id.slice(1)} {r.category}</b><br /></>}{r.id}, {r.reg}, {r.auto}: {r.complaint}
                {r.driverNote && <><br />{t("Driver report")} ({r.passenger}, {r.phone}): {r.driverNote}</>}<br />{r.complaint && <b>{t(complaintStatus(r))}</b>}
                {r.note && <><br />{t("Inspection note")}: {r.note}</>}</p>
              {can("inspect") && r.complaint && !r.inspected && !r.outcome && (
                <>
                  <input placeholder={t("Inspection note")} aria-label={t("Inspection note")} value={notes[r.id] || ""}
                    onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
                  <button onClick={() => store.setRide(r.id, { inspected: true, note: (notes[r.id] || "").trim() })}>{t("Mark inspected")}</button>
                </>
              )}
              {can("challan") && r.complaint && !r.outcome && (
                <>
                  {!r.challan && <button onClick={() => store.setRide(r.id, { challan: true })}>{t("challan")}</button>}
                  {r.challan && <button onClick={() => store.setRide(r.id, { outcome: "Challan issued" })}>{t("Mark challan issued")}</button>}
                  <button onClick={() => store.setRide(r.id, { outcome: "Closed without challan" })}>{t("Close without challan")}</button>
                </>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
