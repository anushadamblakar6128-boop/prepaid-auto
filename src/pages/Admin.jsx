export default function Admin({ store, t }) {
  return (
    <section>
      <h2>{t("admin")}</h2>
      {store.data.drivers.map(d => (
        <div key={d.reg}>
          <p>{d.name}, {d.reg}, {d.auto}</p>
          {[["on", "enabled"], ["night", "pass"]].map(([key, label]) => (
            <label key={key}>
              <input type="checkbox" checked={d[key]} onChange={e => store.setDriver(d.reg, { [key]: e.target.checked })} />
              {t(label)}
            </label>
          ))}
        </div>
      ))}
      {store.data.rides.filter(r => r.complaint).map(r => (
        <p key={r.id}>{r.id}, {r.reg}: {r.complaint}</p>
      ))}
    </section>
  );
}
