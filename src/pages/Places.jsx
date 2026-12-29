import { useState } from "react";

export default function Places({ store, t }) {
  const [name, setName] = useState("");
  const [km, setKm] = useState("");
  const { places } = store.data;
  const taken = places.some(([n]) => n.toLowerCase() === name.trim().toLowerCase());
  const valid = name.trim() && +km > 0 && !taken;
  const add = () => {
    store.setPlaces([...places, [name.trim(), +km]]);
    setName("");
    setKm("");
  };

  return (
    <section>
      <h2>{t("Destinations")}</h2>
      {places.map(([n, k]) => (
        <p key={n} className="item">{t(n)} ({k} km)
          <button disabled={places.length === 1} onClick={() => store.setPlaces(places.filter(p => p[0] !== n))}>{t("Remove")}</button>
        </p>
      ))}
      <input placeholder={t("Destination name")} aria-label={t("Destination name")} value={name} onChange={e => setName(e.target.value)} />
      <input type="number" step="any" placeholder={t("Distance in km")} aria-label={t("Distance in km")} value={km} onChange={e => setKm(e.target.value)} />
      <button disabled={!valid} onClick={add}>{t("Add destination")}</button>
    </section>
  );
}
