import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { translate, savedLang } from "./text.js";

function Verify({ details }) {
  const t = translate(savedLang());
  return (
    <main>
      <h1>{t("Ride verification")}</h1>
      <section>
        <pre>{details}</pre>
        <a href={"https://wa.me/?text=" + encodeURIComponent("Complaint\n" + details)}>{t("Report a problem on WhatsApp")}</a>
      </section>
    </main>
  );
}

const hash = window.location.hash;
const page = hash.startsWith("#ride=")
  ? <Verify details={decodeURIComponent(hash.slice(6))} />
  : <App />;

createRoot(document.getElementById("root")).render(page);