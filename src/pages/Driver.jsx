export default function Driver({ store, t }) {
  const active = store.data.rides.filter(r => r.status !== "completed");
  return (
    <section>
      <h2>{t("driver")}</h2>
      {active.map(r => (
        <div key={r.id}>
          <p>{r.driver}: {r.to}, ₹{r.fare}</p>
          <button onClick={() => store.setRide(r.id, { status: r.status === "booked" ? "started" : "completed" })}>
            {r.status === "booked" ? t("start") : t("finish")}
          </button>
        </div>
      ))}
    </section>
  );
}
