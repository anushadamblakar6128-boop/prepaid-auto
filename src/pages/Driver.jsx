export default function Driver({ store, t, user }) {
  const me = store.data.drivers.find(d => d.reg === user.reg);
  const active = store.data.rides.filter(r => r.reg === user.reg && r.status !== "completed");
  if (!me) return <section><p>Driver record not found. Contact Staff 1.</p></section>;
  return (
    <section>
      <h2>{me.name}, {me.auto}</h2>
      <p>{me.reg}, {me.licence}, {t("expiry")}: {me.expiry}</p>
      <p role="status">{me.on ? "Verified: you can receive rides" : "Waiting for document verification"}</p>
      {active.length === 0 && <p>No rides yet</p>}
      {active.map(r => (
        <div key={r.id}>
          <p>{r.passenger}: {r.to}, ₹{r.fare}</p>
          <button onClick={() => store.setRide(r.id, { status: r.status === "booked" ? "started" : "completed" })}>
            {r.status === "booked" ? t("start") : t("finish")}
          </button>
        </div>
      ))}
    </section>
  );
}
