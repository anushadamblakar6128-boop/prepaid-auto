import { useState } from "react";
import Accounts from "./Accounts.jsx";
import Fares from "./Fares.jsx";

const EMPTY = { name: "", auto: "", licence: "", expiry: "" };
const CAN = {
  police: ["verify", "complaints", "challan"],
  staff1: ["add", "verify"],
  staff2: ["permits", "fares"],
  staff3: ["complaints", "inspect"],
  super: ["accounts", "add", "verify", "permits", "fares", "complaints", "challan", "inspect"]
};

export default function Admin({ store, t, auth, role }) {
  const [form, setForm] = useState(EMPTY);
  const { drivers, rides } = store.data;
  const can = name => CAN[role].includes(name);
  const taken = drivers.some(d => d.auto === form.auto.trim().toUpperCase() || d.licence === form.licence.trim().toUpperCase());
  const ready = Object.values(form).every(v => v.trim()) && !taken;
  const toggles = [can("verify") && ["on", "enabled"], can("permits") && ["night", "pass"]].filter(Boolean);
  const complaints = rides.filter(r => r.complaint);

  const add = () => {
    store.addDriver({
      reg: "DRV-" + (101 + drivers.length), name: form.name.trim(), auto: form.auto.trim().toUpperCase(),
      licence: form.licence.trim().toUpperCase(), expiry: form.expiry, on: false, night: false
    });
    setForm(EMPTY);
  };

  return (
    <>
      {can("accounts") && <Accounts auth={auth} />}
      {can("fares") && <Fares store={store} />}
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
              <p>{d.name}, {d.reg}, {d.auto}<br />{d.licence}, {t("expiry")}: {d.expiry}</p>
              {toggles.map(([key, label]) => (
                <label key={key}>
                  <input type="checkbox" checked={d[key]} onChange={e => store.setDriver(d.reg, { [key]: e.target.checked })} />
                  {t(label)}
                </label>
              ))}
            </div>
          ))}
        </section>
      )}
      {can("complaints") && (
        <section>
          <h2>Complaints</h2>
          {complaints.length === 0 && <p>No complaints</p>}
          {complaints.map(r => (
            <div key={r.id}>
              <p>{r.id}, {r.reg}: {r.complaint}<br />{r.inspected ? "Inspected" : "Not inspected"}{r.challan ? ", challan requested" : ""}</p>
              {can("inspect") && <button disabled={r.inspected} onClick={() => store.setRide(r.id, { inspected: true })}>Mark inspected</button>}
              {can("challan") && <button disabled={r.challan} onClick={() => store.setRide(r.id, { challan: true })}>{t("challan")}</button>}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
