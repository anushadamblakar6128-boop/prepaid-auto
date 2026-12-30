import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { translate, savedLang } from "./text.js";

function Verify({ details, title = "Ride verification" }) {
  const t = translate(savedLang());
  return (
    <main>
      <h1>{t(title)}</h1>
      <section>
        <pre>{details}</pre>
        <a href={"https://wa.me/?text=" + encodeURIComponent("Complaint\n" + details)}>{t("Report a problem on WhatsApp")}</a>
      </section>
    </main>
  );
}

// A signed QR code is checked by the server, so edited or invented codes are rejected
function Signed({ code }) {
  const t = translate(savedLang());
  const [result, setResult] = useState();
  useEffect(() => {
    const [id, sig] = code.split(".");
    fetch(`api/verify?id=${encodeURIComponent(id)}&sig=${encodeURIComponent(sig)}`)
      .then(r => r.json()).then(setResult).catch(() => setResult({ valid: false }));
  }, [code]);
  const ride = result?.ride;
  return (
    <main>
      <h1>{t("Ride verification")}</h1>
      <section>
        {!result ? <p>...</p> : !result.valid ? <p className="bad">{t("Not a valid ride code")}</p> : (
          <>
            <p><b>{t("Genuine ride")}</b></p>
            <pre>{`${t("Ride")} ${ride.id}\n${t("driver")}: ${ride.driver} (${ride.reg})\n${t("auto")}: ${ride.auto}\n${t("Destination")}: ${t(ride.to)}\n${t("Fare")}: ₹${ride.fare}\n${t(ride.status)}`}</pre>
          </>
        )}
      </section>
    </main>
  );
}

const hash = window.location.hash;
const page = hash.startsWith("#v=") ? <Signed code={hash.slice(3)} /> : hash.startsWith("#ride=")
  ? <Verify details={decodeURIComponent(hash.slice(6))} />
  : hash.startsWith("#driver=") ? <Verify title="Driver verification" details={decodeURIComponent(hash.slice(8))} />
  : <App />;

createRoot(document.getElementById("root")).render(page);