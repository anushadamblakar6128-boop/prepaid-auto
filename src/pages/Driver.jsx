import { useEffect, useRef, useState } from "react";
import { shrink } from "../photo.js";
import { current, average, otpLeft } from "../rules.js";
import { DriverQR } from "./Extras.jsx";
import { useShare, RideMap } from "./Live.jsx";
import { Safety, Photos, Expiry, SOS, History } from "./Common.jsx";

export default function Driver({ store, t, user }) {
  const [error, setError] = useState("");
  const me = store.data.drivers.find(d => d.reg === user.reg);
  const mine = store.data.rides.filter(r => r.reg === user.reg);
  const active = mine.filter(r => r.status !== "completed");
  const [otp, setOtp] = useState("");
  const [wrong, setWrong] = useState("");
  const blocked = useShare(store, active[0], "atD");
  const [sharing, setSharing] = useState(false);
  const [denied, setDenied] = useState(false);
  const [stars, setStars] = useState(5);
  const [note, setNote] = useState("");
  const latest = useRef(store);
  latest.current = store;
  const unrated = mine.findLast(r => r.status === "completed" && !r.driverRating);
  const myStars = mine[0]?.driverStars || average(mine, "reg", user.reg, "rating");
  // While waiting for a ride, share position so passengers get the nearest driver
  useEffect(() => {
    if (!sharing || !navigator.geolocation) return;
    let sent = 0;
    const watch = navigator.geolocation.watchPosition(p => {
      setDenied(false);
      if (Date.now() - sent < 8000) return;
      sent = Date.now();
      latest.current.setDriver(user.reg, { loc: [p.coords.latitude, p.coords.longitude], locAt: sent });
    }, () => setDenied(true), { enableHighAccuracy: true });
    return () => navigator.geolocation.clearWatch(watch);
  }, [sharing, user.reg]);
  if (!me) return <section><p>{t("Driver record not found. Contact Staff 1.")}</p></section>;

  const upload = key => async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      // A new photo must be checked again before the driver gets rides
      store.setDriver(me.reg, { [key]: await shrink(file), on: false });
      setError("");
    } catch (err) { setError(err.message); }
  };

  // In server mode the OTP never reaches the driver's phone; the server checks it
  const start = r => {
    if (r.otp && !otpLeft(r)) return setWrong("OTP expired. Ask the passenger for the new one.");
    if (r.otp && r.otp !== otp) return setWrong("Wrong OTP");
    store.setRide(r.id, { status: "started", otp });
    setOtp("");
  };

  return (
    <>
      <section>
        <h2>{me.name}, {me.auto}</h2>
        <p>{me.reg}, {me.licence}</p>
        <Expiry date={me.expiry} label="expiry" t={t} />
        {me.permit && <p>{t("Permit number")}: {me.permit}</p>}
        <Expiry date={me.permitExpiry} label="Permit expiry" t={t} />
        <p role="status">{!current(me) ? t("A document has expired. Contact the office.") :
          me.on ? t("Verified: you can receive rides") : t("Waiting for document verification")}</p>
        <Photos driver={me} t={t} />
        <DriverQR d={me} />
        <p>{t("Your rating")}: {myStars ? `${myStars} ★` : t("New")}</p>
        <label><input type="checkbox" checked={sharing} onChange={e => setSharing(e.target.checked)} />{t("Share my location to get rides")}</label>
        {sharing && denied && <p role="alert">{t("Live location is off on this phone")}</p>}
        {active.length === 0 && [["photo", "Driver photo"], ["autoPhoto", "Auto photo"]].map(([key, label]) => (
          <label key={key} className="field">{t(label)}
            <input type="file" accept="image/*" onChange={upload(key)} />
          </label>
        ))}
        <p className="small">{t("After a new photo, Staff 1 must verify you again.")}</p>
        {error && <p role="alert">{t(error)}</p>}
      </section>
      <section>
        {active.length === 0 && <p>{t("No rides yet")}</p>}
        {active.map(r => (
          <div key={r.id}>
            <p>{r.passenger}: {t(r.to)}, ₹{r.fare}<br />
              {t("Passenger rating")}: {r.passengerStars || average(store.data.rides, "phone", r.phone, "driverRating") || t("New")}</p>
            <RideMap ride={r} t={t} blocked={blocked} />
            {r.a && <a href={`https://www.google.com/maps/dir/?api=1&destination=${(r.status === "booked" ? r.a : r.b).join(",")}`} target="_blank" rel="noreferrer">{t("Open directions")}</a>}
            {r.atP && <a href={"https://maps.google.com/?q=" + r.atP.join(",")} target="_blank" rel="noreferrer">{t("Open passenger location")}</a>}
            {r.status === "booked" && r.accepted && !r.arrived && <button onClick={() => store.setRide(r.id, { arrived: true })}>{t("I have arrived")}</button>}
            {r.status === "booked" && !r.accepted ? (
              <>
                <button onClick={() => store.setRide(r.id, { accepted: true, otpAt: Date.now() })}>{t("Accept ride")}</button>
                <button onClick={() => store.setRide(r.id, { declined: true })}>{t("Decline ride")}</button>
              </>
            ) : r.status === "booked" ? (
              <>
                <input inputMode="numeric" maxLength="4" placeholder={t("OTP from passenger")} aria-label={t("OTP from passenger")} value={otp}
                  onChange={e => { setOtp(e.target.value); setWrong(""); }} />
                <button disabled={otp.length !== 4} onClick={() => start(r)}>{t("start")}</button>
                {wrong && <p role="alert">{t(wrong)}</p>}
              </>
            ) : <button onClick={() => store.setRide(r.id, { status: "completed" })}>{t("finish")}</button>}
          </div>
        ))}
        <SOS store={store} t={t} user={user} ride={active[0]} />
      </section>
      {unrated && (
        <section>
          <h2>{t("Rate your passenger")}: {unrated.passenger}</h2>
          <select aria-label={t("Rate your passenger")} value={stars} onChange={e => setStars(+e.target.value)}>
            {[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}
          </select>
          <textarea placeholder={t("Report a problem (optional)")} value={note} onChange={e => setNote(e.target.value)} />
          <button onClick={() => { store.setRide(unrated.id, { driverRating: stars, driverNote: note }); setNote(""); setStars(5); }}>{t("submit")}</button>
        </section>
      )}
      <Safety t={t} details={active[0] ? `Ride ${active[0].id}\n${me.auto}` : me.auto} />
      <History rides={mine} t={t} />
    </>
  );
}
