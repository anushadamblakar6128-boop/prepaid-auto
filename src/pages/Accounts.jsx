import { useState } from "react";
import { ROLES, register } from "../auth.js";

const EMPTY = { name: "", phone: "", password: "", role: "police" };
const STAFF = ["police", "staff1", "staff2", "staff3"];

export default function Accounts({ auth, t }) {
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState([]);
  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const create = async e => {
    e.preventDefault();
    try {
      await (auth.create || register)(form);
      setMessage(["Account created", ROLES[form.role]]);
      setForm(EMPTY);
      auth.refresh();
    } catch (err) { setMessage([err.message]); }
  };

  return (
    <section>
      <h2>{t("Create staff account")}</h2>
      <form onSubmit={create}>
        <select aria-label={t("Staff role")} value={form.role} onChange={set("role")}>
          {STAFF.map(r => <option key={r} value={r}>{t(ROLES[r])}</option>)}
        </select>
        <input placeholder={t("Full name")} value={form.name} onChange={set("name")} />
        <input placeholder={t("Phone number")} value={form.phone} onChange={set("phone")} />
        <input type="password" placeholder={t("Password (8 or more characters)")} value={form.password} onChange={set("password")} />
        <button>{t("Create account")}</button>
      </form>
      {message.length > 0 && <p role="status">{message.map(t).join(": ")}</p>}
      <h2>{t("All accounts")}</h2>
      {auth.users.map(u => (
        <p key={u.phone}>
          {u.name}, {u.phone}<br />{t(ROLES[u.role])}
          {u.role !== "super" && (
            <button onClick={() => auth.setActive(u.phone, !u.active)}>{t(u.active ? "Disable" : "Enable")}</button>
          )}
        </p>
      ))}
    </section>
  );
}
