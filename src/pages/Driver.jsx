import { useState } from "react";
import { shrink } from "../photo.js";
import { current } from "../rules.js";
import { useShare, RideMap } from "./Live.jsx";
import { Photos, Expiry, SOS, History } from "./Common.jsx";

export default function Driver({ store, t, user }) {
  const [error, setError] = useState("");
  const me = store.data.drivers.find(d => d.reg === user.reg);
  const mine = store.data.rides.filter(r => r.reg === user.reg);
  const active = mine.filter(r => r.status !== "completed");
  const [otp, setOtp] = useState("");
  const [wrong, setWrong] = useState(false);
  const blocked = useShare(store, active[0], "atD");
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
    if (r.otp && r.otp !== otp) return setWrong(true);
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
            <p>{r.passenger}: {t(r.to)}, ₹{r.fare}</p>
            <RideMap ride={r} t={t} blocked={blocked} />
            {r.a && <a href={`https://www.google.com/maps/dir/?api=1&destination=${(r.status === "booked" ? r.a : r.b).join(",")}`} target="_blank" rel="noreferrer">{t("Open directions")}</a>}
            {r.status === "booked" ? (
              <>
                <input inputMode="numeric" maxLength="4" placeholder={t("OTP from passenger")} aria-label={t("OTP from passenger")} value={otp}
                  onChange={e => { setOtp(e.target.value); setWrong(false); }} />
                <button disabled={otp.length !== 4} onClick={() => start(r)}>{t("start")}</button>
                {wrong && <p role="alert">{t("Wrong OTP")}</p>}
              </>
            ) : <button onClick={() => store.setRide(r.id, { status: "completed" })}>{t("finish")}</button>}
          </div>
        ))}
        <SOS store={store} t={t} user={user} ride={active[0]} />
      </section>
      <History rides={mine} t={t} />
    </>
  );
}
