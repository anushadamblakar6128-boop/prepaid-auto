import { useState } from "react";
import { useStore } from "./store.js";
import { stats } from "./rules.js";
import { translate } from "./text.js";
import { useAuth, ROLES } from "./auth.js";
import Login from "./pages/Login.jsx";
import Passenger from "./pages/Passenger.jsx";
import Driver from "./pages/Driver.jsx";
import Admin from "./pages/Admin.jsx";

const PAGES = { passenger: Passenger, driver: Driver };

export default function App() {
  const store = useStore();
  const [lang, setLang] = useState(0);
  const auth = useAuth();
  const { user } = auth;
  const t = translate(lang);
  const list = Object.entries(stats(store.data));
  const Page = user && (PAGES[user.role] || Admin);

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
        {!user ? <Login auth={auth} store={store} /> : (
          <>
            <p><b>{user.name}</b>, {ROLES[user.role]}</p>
            <button onClick={auth.logout}>Log out</button>
            <Page key={user.phone} store={store} t={t} user={user} auth={auth} role={user.role} />
            <section className="stats">{list.map(([k, v]) => <div key={k}>{t(k)}<b>{v}</b></div>)}</section>
          </>
        )}
        <section><h2>{t("vh")}</h2><p>{t("vision")}</p></section>
        <section><h2>{t("ah")}</h2><p>{t("about")}</p></section>
      </main>
    </>
  );
}