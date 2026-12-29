import { useState } from "react";

const EMPTY = { name: "", auto: "", licence: "", expiry: "" };

export default function Admin({ store, t }) {
  const [form, setForm] = useState(EMPTY);
  const { drivers, rides } = store.data;
  const taken = drivers.some(d => d.auto === form.auto.trim().toUpperCase() || d.licence === form.licence.trim().toUpperCase());
  const ready = Object.values(form).every(v => v.trim()) && !taken;

  const add = () => {
    store.addDriver({
      reg: "DRV-" + (101 + drivers.length), name: form.name.trim(), auto: form.auto.trim().toUpperCase(),
      licence: form.licence.trim().toUpperCase(), expiry: form.expiry, on: false, night: false
    });
    setForm(EMPTY);
  };

  return (
    <section>
      <h2>{t("add")}</h2>
      {Object.keys(EMPTY).map(key => (
        <input key={key} type={key === "expiry" ? "date" : "text"} placeholder={t(key)} aria-label={t(key)}
          value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
      ))}
      <button disabled={!ready} onClick={add}>{t("add")}</button>
      {taken && <p role="alert">{t("taken")}</p>}
      <h2>{t("driver")}</h2>
      {drivers.map(d => (
        <div key={d.reg}>
          <p>{d.name}, {d.reg}, {d.auto}<br />{d.licence}, {t("expiry")}: {d.expiry}</p>
          {[["on", "enabled"], ["night", "pass"]].map(([key, label]) => (
            <label key={key}>
              <input type="checkbox" checked={d[key]} onChange={e => store.setDriver(d.reg, { [key]: e.target.checked })} />
              {t(label)}
            </label>
          ))}
        </div>
      ))}
      {rides.filter(r => r.complaint).map(r => (
        <div key={r.id}>
          <p>{r.id}, {r.reg}: {r.complaint}</p>
          <button disabled={r.challan} onClick={() => store.setRide(r.id, { challan: true })}>{t("challan")}</button>
        </div>
      ))}
    </section>
  );
}