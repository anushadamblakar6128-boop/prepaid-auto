import { useState } from "react";
import { complaintStatus, today } from "../rules.js";

export function Photos({ driver, t }) {
  return (
    <div className="photos">
      {driver.photo && <img src={driver.photo} alt={t("Driver photo")} />}
      {driver.autoPhoto && <img src={driver.autoPhoto} alt={t("Auto photo")} />}
    </div>
  );
}

export function Expiry({ date, label, t }) {
  if (!date) return null;
  const days = Math.round((new Date(date) - new Date(today())) / 86400000);
  return (
    <p className={days < 0 ? "bad" : days <= 30 ? "warn" : ""}>
      {t(label)}: {date}{days < 0 ? ` (${t("Expired")})` : days <= 30 ? ` (${t("Expires soon")})` : ""}
    </p>
  );
}

export function SOS({ store, t, user, ride }) {
  const raise = () => {
    const id = "S" + Date.now();
    store.addAlert({ id, by: user.name, phone: user.phone, ride: ride?.id, auto: ride?.auto, time: new Date().toLocaleString("en-IN") });
    navigator.geolocation?.getCurrentPosition(
      p => store.setAlert(id, { at: `${p.coords.latitude},${p.coords.longitude}` }), () => {}, { maximumAge: 60000, timeout: 10000 });
  };
  return (
    <>
      <a className="sos" href="tel:112" onClick={raise}>{t("SOS: call 112")}</a>
      <p className="small">{t("In an emergency, make the 112 call. The app alert is only a demo record.")}</p>
    </>
  );
}

export function History({ rides, t }) {
  return (
    <section>
      <h2>{t("Ride history")}</h2>
      {rides.length === 0 && <p>{t("No rides yet")}</p>}
      {[...rides].reverse().map(r => (
        <p key={r.id} className="item">
          {r.id}: {t(r.to)}, ₹{r.fare}<br />{r.auto}, {r.driver}<br />{t(r.status)}
          {r.status === "completed" && <><br />Receipt: {r.km} km, {r.shift === "night" ? "night rate" : "day rate"}, {r.method || "Cash"}, total ₹{r.fare}</>}
          {r.complaint && <><br />C-{r.id.slice(1)} {r.category}<br />{t("Complaint")}: {t(complaintStatus(r))}</>}
        </p>
      ))}
    </section>
  );
}

export function Safety({ t, details = "Smart Auto Shivamogga" }) {
  const [phone, setPhone] = useState(() => localStorage.getItem("sa-trusted") || "");
  const send = () => {
    const open = where => window.location.assign(`https://wa.me/91${phone}?text=` + encodeURIComponent(details + where));
    if (!navigator.geolocation) return open("");
    navigator.geolocation.getCurrentPosition(
      p => open(`\nhttps://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`), () => open(""), { maximumAge: 60000, timeout: 10000 });
  };
  return (
    <section>
      <h2>{t("Women's safety")}</h2>
      <label className="field">{t("Trusted contact number")}
        <input inputMode="numeric" maxLength="10" value={phone}
          onChange={e => { setPhone(e.target.value); localStorage.setItem("sa-trusted", e.target.value); }} />
      </label>
      <button type="button" disabled={!/^\d{10}$/.test(phone)} onClick={send}>{t("Send my trip and location")}</button>
      <a className="sos" href="tel:181">{t("Women helpline: call 181")}</a>
    </section>
  );
}
