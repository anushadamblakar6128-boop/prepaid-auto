import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { PLACES, fare, findDriver, isNight } from "../rules.js";

export default function Passenger({ store, t, user, auth }) {
  const [place, setPlace] = useState(0);
  const [shift, setShift] = useState(() => (isNight() ? "night" : "day"));
  useEffect(() => {
    const timer = setInterval(() => setShift(isNight() ? "night" : "day"), 10000);
    return () => clearInterval(timer);
  }, []);
  const [rating, setRating] = useState(5);
  const [complaint, setComplaint] = useState("");
  const [method, setMethod] = useState("Cash");
  const [paid, setPaid] = useState(false);
  const [name, km] = PLACES[place];
  const ride = store.data.rides.findLast(r => r.phone === user.phone && !r.rating);
  const online = auth.users.filter(u => u.role === "driver" && u.active).map(u => u.reg);
  const free = findDriver(store.data, shift, online);
  const price = fare(km, shift, store.data.rates);
  const text = ride && `Ride ${ride.id}\nDriver: ${ride.driver} (${ride.reg})\nAuto: ${ride.auto}\nTo: ${ride.to}\nFare: ₹${ride.fare}\nPaid by: ${ride.method || "Cash"}`;

  const shareLocation = () => navigator.geolocation.getCurrentPosition(
    p => window.location.assign("https://wa.me/?text=" + encodeURIComponent(`${text}\nMy location: https://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`)),
    () => alert(t("noloc"))
  );
  const book = () => {
    setPaid(false);
    store.addRide({
      id: "R" + Date.now(), reg: free.reg, driver: free.name, auto: free.auto,
      to: name, fare: price, method, phone: user.phone, passenger: user.name, status: "booked"
    });
  };
  const rate = () => {
    store.setRide(ride.id, { rating, complaint });
    setComplaint("");
  };

  if (!ride) return (
    <section>
      <select value={place} onChange={e => setPlace(+e.target.value)}>
        {PLACES.map(([n, k], i) => <option key={n} value={i}>{n} ({k} km)</option>)}
      </select>
      <p>{t(shift)}</p>
      <h2>₹{price}</h2>
      <select value={method} onChange={e => setMethod(e.target.value)}>
        <option>Cash</option><option>UPI</option>
      </select>
      <label><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} />{t("paid")}</label>
      <button disabled={!free || !paid} onClick={book}>{free ? t("book") : t("none")}</button>
    </section>
  );

  return (
    <section>
      <div className="avatar">{ride.driver[0]}</div>
      <pre>{text}</pre>
      <div className="qr"><QRCodeSVG value={"https://anushadamblakar6128-boop.github.io/prepaid-auto/#ride=" + encodeURIComponent(text)} size={240} /></div>
      <a href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noreferrer">{t("wa")}</a>
      <button onClick={shareLocation}>{t("location")}</button>
      <p><a href="tel:112">SOS 112</a></p>
      {ride.status === "completed" && (
        <>
          <select value={rating} onChange={e => setRating(+e.target.value)}>
            {[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}
          </select>
          <textarea placeholder={t("complaint")} value={complaint} onChange={e => setComplaint(e.target.value)} />
          <button onClick={rate}>{t("submit")}</button>
        </>
      )}
    </section>
  );
}