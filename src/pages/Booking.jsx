import { useEffect, useState } from "react";
import { fare, nearby } from "../rules.js";
import { routeKm, search } from "../geo.js";
import MapView from "./MapView.jsx";

export default function Booking({ store, t, shift, choice, setChoice, free, onBook, online }) {
  const [from, setFrom] = useState();
  const [to, setTo] = useState();
  const [picking, setPicking] = useState("from");
  const [focus, setFocus] = useState();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState([]);
  const [message, setMessage] = useState("");
  const [trip, setTrip] = useState();
  const [method, setMethod] = useState("Cash");
  const [paid, setPaid] = useState(false);
  const [accuracy, setAccuracy] = useState();

  useEffect(() => {
    setTrip();
    if (!from || !to) return;
    let current = true;
    routeKm(from, to.pos).then(r => current && setTrip(r));
    return () => { current = false; };
  }, [from, to]);

  const choose = (pos, name) => {
    if (picking === "from") { setFrom(pos); setPicking("to"); }
    else setTo({ pos, name });
  };
  const locate = () => {
    setMessage("");
    const fail = () => setMessage("Could not get your location. Tap the map instead.");
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(p => {
      const pos = [p.coords.latitude, p.coords.longitude];
      setFrom(pos); setFocus(pos); setPicking("to");
      setAccuracy(Math.round(p.coords.accuracy));
    }, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };
  const find = async e => {
    e.preventDefault();
    setMessage("");
    try {
      const list = await search(query);
      setFound(list);
      if (!list.length) setMessage("Place not found. Tap the map instead.");
    } catch { setMessage("Search is not available. Tap the map instead."); }
  };
  const valid = trip && trip.km >= 0.1 && trip.km <= 50;
  const price = valid && fare(trip.km, shift, store.data.rates);
  const { rate, fee } = store.data.rates;
  const night = valid ? price - fare(trip.km, "day", store.data.rates) : 0;
  const drivers = (store.nearby ? store.nearby[shift] : nearby(store.data, shift, online)) || [];

  return (
    <section>
      <nav>
        <button type="button" aria-pressed={picking === "from"} onClick={() => setPicking("from")}>{t("Set pickup")}</button>
        <button type="button" aria-pressed={picking === "to"} onClick={() => setPicking("to")}>{t("Set destination")}</button>
      </nav>
      <button type="button" onClick={locate}>{t("Use my exact location")}</button>
      {accuracy && <p className="small">{t("Location accuracy in metres")}: {accuracy}. {t("If the pin is wrong, choose Set pickup and tap your exact spot.")}</p>}
      <form onSubmit={find}>
        <input placeholder={t("Search a place")} aria-label={t("Search a place")} value={query} onChange={e => setQuery(e.target.value)} />
        <button disabled={!query.trim()}>{t("Search")}</button>
      </form>
      {found.map(p => (
        <button type="button" className="plain" key={p.name + p.pos} onClick={() => { choose(p.pos, p.name); setFocus(p.pos); setFound([]); }}>{p.name}</button>
      ))}
      {message && <p role="alert">{t(message)}</p>}
      <p className="small">{t("Tap the map to place the point")}</p>
      <MapView focus={focus} onPick={choose} markers={[
        { pos: from, label: t("Pickup"), color: "#136b43" },
        { pos: to?.pos, label: t("Destination"), color: "#c62828" },
        ...drivers.map((pos, i) => ({ pos, label: `${t("driver")} ${i + 1}`, color: "#8a5300" }))
      ]} />
      <label className="field">{t("Ride time")}
        <select value={choice} onChange={e => setChoice(e.target.value)}>
          <option value="auto">{t("Automatic (by clock)")}</option>
          <option value="day">{t("day")}</option>
          <option value="night">{t("night")}</option>
        </select>
      </label>
      <p>{t(shift)}</p>
      <p role="status">{t("Free drivers on the map")}: {drivers.length}</p>
      {!free && <p role="alert">{t("A driver needs: Enabled by Staff 1, no unfinished ride, and Night pass for night rides.")}</p>}
      {from && to && !trip && <p>{t("Calculating distance")}</p>}
      {trip && !valid && <p role="alert">{t("Choose places between 0.1 and 50 km apart")}</p>}
      {valid && (
        <>
          <h2>₹{price}</h2>
          <p>{t("Distance fare")}: {trip.km} km × ₹{rate} = ₹{price - night - fee}<br />
            {shift === "night" ? `${t("Night charge")}: ₹${night}` : t("Day: no extra charge")}
            {fee > 0 && <><br />{t("Government fee")}: ₹{fee}</>}<br />
            <span className="small">{t(trip.road ? "Road distance" : "Estimated distance")}</span></p>
        </>
      )}
      <select value={method} onChange={e => setMethod(e.target.value)}>
        <option value="Cash">{t("Cash")}</option><option value="UPI">UPI</option>
      </select>
      <label><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} />{t("paid")}</label>
      <button disabled={!free || !paid || !valid} onClick={() => {
        onBook({ a: from, b: to.pos, to: to.name || to.pos.map(n => n.toFixed(5)).join(", "), km: trip.km, fare: price, method, shift });
        setPaid(false);
      }}>{free ? t("book") : t("none")}</button>
    </section>
  );
}
