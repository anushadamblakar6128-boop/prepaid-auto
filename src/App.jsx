import { useEffect, useState } from "react";
import { useStore } from "./store.js";
import { stats } from "./rules.js";
import { translate, savedLang } from "./text.js";
import { useAuth, ROLES } from "./auth.js";
import { SERVER, useRemoteStore, useRemoteAuth } from "./remote.js";
import Login from "./pages/Login.jsx";
import Passenger from "./pages/Passenger.jsx";
import Driver from "./pages/Driver.jsx";
import { PublicInfo } from "./pages/Extras.jsx";
import Compliance from "./pages/Compliance.jsx";
import Admin from "./pages/Admin.jsx";

const PAGES = { passenger: Passenger, driver: Driver };
const useData = SERVER ? useRemoteStore : useStore;
const useSession = SERVER ? useRemoteAuth : useAuth;

export default function App() {
  const store = useData();
  const [lang, setLang] = useState(savedLang);
  useEffect(() => {
    localStorage.setItem("sa-lang", lang);
    document.documentElement.lang = ["en", "te", "hi", "kn"][lang];
  }, [lang]);
  const auth = useSession();
  const { user } = auth;
  const t = translate(lang);
  const list = Object.entries(store.stats || (SERVER ? {} : stats(store.data)));
  const Page = user && (PAGES[user.role] || Admin);
  const office = user && !PAGES[user.role];

  return (
    <>
      {office && <div className="tick"><span>{list.map(([k, v]) => `${t(k)}: ${v}`).join("   |   ")}</span></div>}
      <main>
        <p className="center">🛺 {t("Student prototype")}</p>
        <select value={lang} onChange={e => setLang(+e.target.value)}>
          <option value="0">English</option>
          <option value="1">తెలుగు</option>
          <option value="2">हिन्दी</option>
          <option value="3">ಕನ್ನಡ</option>
        </select>
        <h1>{t("title")}</h1>
        {auth.loading ? <p>...</p> : !user ? <Login auth={auth} store={store} t={t} /> : (
          <>
            <p><b>{user.name}</b>, {t(ROLES[user.role])}</p>
            <button onClick={auth.logout}>{t("Log out")}</button>
            <Page key={user.phone} store={store} t={t} user={user} auth={auth} role={user.role} />
            <Compliance key={"c" + user.phone} store={store} user={user} />
            {office && <section className="stats">{list.map(([k, v]) => <div key={k}>{t(k)}<b>{v}</b></div>)}</section>}
          </>
        )}
        <PublicInfo drivers={SERVER ? store.data.registry || [] : store.data.drivers} />
        <section><h2>{t("vh")}</h2><p>{t("vision")}</p></section>
        <section><h2>{t("ah")}</h2><p>{t("about")}</p></section>
        <p className="center"><a href={"https://wa.me/?text=" + encodeURIComponent("Smart Auto Shivamogga: https://anushadamblakar6128-boop.github.io/prepaid-auto/")} target="_blank" rel="noreferrer">{t("Share this website on WhatsApp")}</a></p>
        <p className="center"><a href="tel:18000000000">{t("Helpline")} 1800-000-0000 ({t("sample")})</a></p>
      </main>
    </>
  );
}