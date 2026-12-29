import { useState } from "react";
import { useStore } from "./store.js";
import { stats } from "./rules.js";
import { translate } from "./text.js";
import Passenger from "./pages/Passenger.jsx";
import Driver from "./pages/Driver.jsx";
import Admin from "./pages/Admin.jsx";

const PAGES = { passenger: Passenger, driver: Driver, admin: Admin };

export default function App() {
  const store = useStore();
  const [lang, setLang] = useState(0);
  const [user, setUser] = useState(false);
  const [page, setPage] = useState("passenger");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState(false);
  const t = translate(lang);
  const list = Object.entries(stats(store.data));
  const Page = PAGES[page];
  const login = () => (/^\d{10}$/.test(phone) && otp === "1234" ? setUser(true) : setError(true));

  return (
    <>
      <div className="tick"><span>{list.map(([k, v]) => `${t(k)}: ${v}`).join("   |   ")}</span></div>
      <main>
        <select value={lang} onChange={e => setLang(+e.target.value)}>
          <option value="0">English</option>
          <option value="1">తెలుగు</option>
          <option value="2">हिन्दी</option>
          <option value="3">ಕನ್ನಡ</option>
        </select>
        <h1>{t("title")}</h1>
        {!user ? (
          <section>
            <input placeholder={t("phone")} value={phone} maxLength="10" onChange={e => setPhone(e.target.value)} />
            <input placeholder={t("otp")} value={otp} maxLength="4" onChange={e => setOtp(e.target.value)} />
            <button onClick={login}>{t("login")}</button>
            {error && <p role="alert">{t("bad")}</p>}
          </section>
        ) : (
          <>
            <nav>{Object.keys(PAGES).map(p => (
              <button key={p} aria-pressed={p === page} onClick={() => setPage(p)}>{t(p)}</button>
            ))}</nav>
            <Page store={store} t={t} />
            <section className="stats">{list.map(([k, v]) => <div key={k}>{t(k)}<b>{v}</b></div>)}</section>
          </>
        )}
        <section><h2>{t("vh")}</h2><p>{t("vision")}</p></section>
        <section><h2>{t("ah")}</h2><p>{t("about")}</p></section>
      </main>
    </>
  );
}