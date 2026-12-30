import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { findDriver, isNight, average, current, otpLeft } from "../rules.js";
import Booking from "./Booking.jsx";
import { CATEGORIES } from "./Extras.jsx";
import { useShare, RideMap } from "./Live.jsx";
import { SERVER } from "../remote.js";
import { Safety, Photos, SOS, History } from "./Common.jsx";

export default function Passenger({ store, t, user, auth }) {
  const [clock, setShift] = useState(() => (isNight() ? "night" : "day"));
  const [choice, setChoice] = useState("auto");
  const shift = choice === "auto" ? clock : choice;
  useEffect(() => {
    const timer = setInterval(() => setShift(isNight() ? "night" : "day"), 10000);
    return () => clearInterval(timer);
  }, []);
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [rating, setRating] = useState(5);
  const [complaint, setComplaint] = useState("");
  const mine = store.data.rides.filter(r => r.phone === user.phone);
  const ride = mine.findLast(r => !r.rating);
  const driver = ride && store.data.drivers.find(d => d.reg === ride.reg);
  const newOtp = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
  const left = ride ? ride.otpLeft ?? otpLeft(ride) : 0;
  const verified = driver && (driver.verified ?? (driver.on && current(driver)));
  // The server renews the OTP itself; the browser-only copy renews it here
  useEffect(() => {
    if (!SERVER && ride?.status === "booked" && !left) store.setRide(ride.id, { otp: newOtp(), otpAt: Date.now() });
  }, [ride?.id, ride?.status, left]);
  const blocked = useShare(store, ride, "atP");
  const online = auth.users.filter(u => u.role === "driver" && u.active).map(u => u.reg);
  const free = store.free ? store.free[shift] : findDriver(store.data, shift, online);
  const stars = ride && (ride.driverStars || average(store.data.rides, "reg", ride.reg, "rating"));
  const text = ride && `Ride ${ride.id}\nDriver: ${ride.driver} (${ride.reg})\nAuto: ${ride.auto}\nTo: ${ride.to}\nFare: ₹${ride.fare}\nPaid by: ${ride.method || "Cash"}${driver ? `\nLicence: ${driver.licence} (valid to ${driver.expiry})\nVerified: ${verified ? "Yes" : "No"}` : ""}`;

  const book = trip => {
    const near = store.free ? {} : findDriver(store.data, shift, online, trip.a);
    store.addRide({
    ...trip, id: "R" + Date.now(), reg: near.reg, driver: near.name, auto: near.auto,
    otp: newOtp(), otpAt: Date.now(),
    phone: user.phone, passenger: user.name, status: "booked"
    });
  };
  const rate = () => {
    store.setRide(ride.id, { rating, complaint, category: complaint.trim() ? category : "" });
    setComplaint("");
  };

  if (!ride) return (
    <>
      <Booking store={store} t={t} shift={shift} choice={choice} setChoice={setChoice} free={free} onBook={book} online={online} />
      <Safety t={t} />
      <SOS store={store} t={t} user={user} />
      <History rides={mine} t={t} />
    </>
  );

  return (
    <>
    <section>
      {driver?.photo || driver?.autoPhoto ? <Photos driver={driver} t={t} /> : <div className="avatar">{ride.driver[0]}</div>}
      <pre>{`${t("Ride")} ${ride.id}
${t("driver")}: ${ride.driver} (${ride.reg})
${t("auto")}: ${ride.auto}
${t("Destination")}: ${t(ride.to)}
${t("Fare")}: ₹${ride.fare}
${t("Paid by")}: ${t(ride.method || "Cash")}
${t(ride.status)}`}</pre>
      {ride.status === "booked" && !ride.accepted && <p role="status">{t("Waiting for the driver to accept")}</p>}
      {ride.status === "booked" && ride.arrived && <p role="alert"><strong>{t("Your driver has arrived")}</strong></p>}
      {ride.status === "started" && <p role="status">{t("Ride in progress")}</p>}
      {ride.status === "completed" && <p role="status"><strong>{t("You have reached your destination")}</strong></p>}
      {ride.status === "booked" && ride.accepted && ride.otp && <p className="otp">{t("Tell this OTP to your driver")}<b>{ride.otp}</b>{t("Seconds left")}: {left}<br />
        <a href={"https://wa.me/?text=" + encodeURIComponent(`Smart Auto OTP: ${ride.otp} (${ride.auto}). Valid for ${left} seconds.`)} target="_blank" rel="noreferrer">{t("Share OTP on WhatsApp")}</a></p>}
      {verified ? <p><strong>✓ {t("Verified driver")}</strong><br />{t("Licence number")}: {driver.licence}<br />{t("Licence expiry")}: {driver.expiry}<br />{t("Match the face and auto number before you get in.")}</p>
        : driver && <p role="alert">{t("Driver is not verified. Do not take this ride.")}</p>}
      {ride.atD && <a href={"https://maps.google.com/?q=" + ride.atD.join(",")} target="_blank" rel="noreferrer">{t("Open driver location")}</a>}
      {ride.atD && <a href={"https://wa.me/?text=" + encodeURIComponent(`Driver location: https://maps.google.com/?q=${ride.atD.join(",")}\n${text}`)} target="_blank" rel="noreferrer">{t("Share driver location on WhatsApp")}</a>}
      <p>{t("Driver rating")}: {stars ? `${stars} ★` : t("New")}</p>
      <RideMap ride={ride} t={t} blocked={blocked} />
      <div className="qr"><QRCodeSVG value={SERVER ? `${window.location.origin}/#v=${ride.id}.${ride.sig}` : "https://anushadamblakar6128-boop.github.io/prepaid-auto/#ride=" + encodeURIComponent(text)} size={240} /></div>
      <a href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noreferrer">{t("wa")}</a>
      <a href={"https://wa.me/?text=" + encodeURIComponent(`${text}\nMy location: https://maps.google.com/?q=${(ride.atP || ride.a || []).join(",")}`)} target="_blank" rel="noreferrer">{t("location")}</a>
      <SOS store={store} t={t} user={user} ride={ride} />
      {ride.status === "completed" && (
        <>
          <select value={rating} onChange={e => setRating(+e.target.value)}>
            {[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}
          </select>
          <select aria-label="Complaint type" value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <textarea placeholder={t("complaint")} value={complaint} onChange={e => setComplaint(e.target.value)} />
          <button onClick={rate}>{t("submit")}</button>
        </>
      )}
    </section>
    <Safety t={t} details={text} />
    <History rides={mine} t={t} />
    </>
  );
}