import { useState } from "react";
<div className="qr"><QRCodeSVG value={"https://anushadamblakar6128-boop.github.io/prepaid-auto/#ride=" + encodeURIComponent(text)} size={240} /></div>
import { PLACES, fare, findDriver } from "../rules.js";

export default function Passenger({ store, t }) {
  const [place, setPlace] = useState(0);
  const [shift, setShift] = useState("day");
  const [rating, setRating] = useState(5);
  const [complaint, setComplaint] = useState("");
  const [name, km] = PLACES[place];
  const ride = store.data.rides.findLast(r => !r.rating);
  const free = findDriver(store.data, shift);
  const text = ride && `Ride ${ride.id}\nDriver: ${ride.driver} (${ride.reg})\nAuto: ${ride.auto}\nTo: ${ride.to}\nFare: ₹${ride.fare}`;

  const book = () => store.addRide({
    id: "R" + Date.now(), reg: free.reg, driver: free.name, auto: free.auto,
    to: name, fare: fare(km, shift), status: "booked"
  });
  const rate = () => {
    store.setRide(ride.id, { rating, complaint });
    setComplaint("");
  };

  if (!ride) return (
    <section>
      <select value={place} onChange={e => setPlace(+e.target.value)}>
        {PLACES.map(([n, k], i) => <option key={n} value={i}>{n} ({k} km)</option>)}
      </select>
      <select value={shift} onChange={e => setShift(e.target.value)}>
        <option value="day">{t("day")}</option><option value="night">{t("night")}</option>
      </select>
      <h2>₹{fare(km, shift)}</h2>
      <button disabled={!free} onClick={book}>{free ? t("book") : t("none")}</button>
    </section>
  );

  return (
    <section>
      <pre>{text}</pre>
      <div className="qr"><QRCodeSVG value={text} size={160} /></div>
      <a href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noreferrer">{t("wa")}</a>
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
