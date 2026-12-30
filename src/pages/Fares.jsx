import { useState } from "react";

const LABELS = { rate: "Rupees per km", min: "Minimum fare", night: "Night multiplier" };

export default function Fares({ store, t }) {
  const [form, setForm] = useState({ min: 40, ...store.data.rates });
  const [saved, setSaved] = useState(false);
  const valid = +form.rate > 0 && form.fee !== "" && +form.fee >= 0 && +form.night >= 1;
  const save = () => {
    store.setRates({ rate: +form.rate, min: +form.min, fee: +form.fee, night: +form.night });
    setSaved(true);
  };

  return (
    <section>
      <h2>{t("Fare rates")}</h2>
      {Object.keys(LABELS).map(key => (
        <label key={key} className="field">{t(LABELS[key])}
          <input type="number" step="any" value={form[key]}
            onChange={e => { setForm({ ...form, [key]: e.target.value }); setSaved(false); }} />
        </label>
      ))}
      <button disabled={!valid} onClick={save}>{t("Save fares")}</button>
      {saved && <p role="status">{t("Fares saved")}</p>}
    </section>
  );
}
