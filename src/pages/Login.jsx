import { useState } from "react";
import { ROLES, check, register, login } from "../auth.js";
import { today } from "../rules.js";

const EMPTY = { name: "", phone: "", password: "", auto: "", licence: "", expiry: "" };
const LABELS = { name: "Full name", phone: "Phone number", password: "Password (8 or more characters)", auto: "Auto number", licence: "Licence number", expiry: "Licence expiry" };

export default function Login({ auth, store, t }) {
  const setup = !auth.users.some(u => u.role === "super");
  const [signup, setSignup] = useState(false);
  const [role, setRole] = useState("passenger");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const creating = setup || signup;
  const driving = !setup && signup && role === "driver";
  const fields = ["phone", "password"];
  if (creating) fields.unshift("name");
  if (driving) fields.push("auto", "licence", "expiry");

  const addDriverRecord = () => {
    const auto = form.auto.trim().toUpperCase(), licence = form.licence.trim().toUpperCase();
    if (!auto || !licence || !form.expiry) throw new Error("Enter auto number, licence number and expiry");
    if (form.expiry < today()) throw new Error("This licence has expired");
    const { drivers } = store.data;
    const same = drivers.find(d => d.auto === auto && d.licence === licence);
    if (same && !auth.users.some(u => u.reg === same.reg)) return same.reg;
    if (drivers.some(d => d.auto === auto || d.licence === licence)) throw new Error("Auto or licence already registered");
    const reg = "DRV-" + (101 + drivers.length);
    store.addDriver({ reg, name: form.name.trim(), auto, licence, expiry: form.expiry, on: false, night: false });
    return reg;
  };

  const submit = async e => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (auth.submit) await auth.submit(creating, { ...form, role: setup ? "super" : role });
      else {
      if (creating) {
        const problem = check(form);
        if (problem) throw new Error(problem);
        const reg = driving ? addDriverRecord() : undefined;
        await register({ ...form, role: setup ? "super" : role, reg });
      }
      await login(form.phone, form.password);
      auth.refresh();
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <section>
      <h2>{t(setup ? "First-time setup: Super Administrator" : signup ? "Register" : "Log in")}</h2>
      <form onSubmit={submit}>
        {!setup && signup && (
          <select aria-label={t("Account type")} value={role} onChange={e => setRole(e.target.value)}>
            <option value="passenger">{t(ROLES.passenger)}</option>
            <option value="driver">{t(ROLES.driver)}</option>
          </select>
        )}
        {fields.map(key => (
          <label key={key} className="field">{t(LABELS[key])}
            <input type={key === "password" ? "password" : key === "expiry" ? "date" : "text"}
              value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
        <button disabled={busy}>{t(setup ? "Create Super Administrator" : signup ? "Register" : "Log in")}</button>
      </form>
      {error && <p role="alert">{t(error)}</p>}
      {!setup && (
        <button type="button" className="plain" onClick={() => { setSignup(!signup); setError(""); }}>
          {t(signup ? "I already have an account" : "New passenger or driver? Register")}
        </button>
      )}
    </section>
  );
}
