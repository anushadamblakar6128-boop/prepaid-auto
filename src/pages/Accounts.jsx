import { useState } from "react";
import { ROLES, register } from "../auth.js";

const EMPTY = { name: "", phone: "", password: "", role: "police" };
const STAFF = ["police", "staff1", "staff2", "staff3"];

export default function Accounts({ auth }) {
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState("");
  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const create = async e => {
    e.preventDefault();
    try {
      await register(form);
      setMessage(`Created ${ROLES[form.role]} account`);
      setForm(EMPTY);
      auth.refresh();
    } catch (err) { setMessage(err.message); }
  };

  return (
    <section>
      <h2>Create staff account</h2>
      <form onSubmit={create}>
        <select aria-label="Staff role" value={form.role} onChange={set("role")}>
          {STAFF.map(r => <option key={r} value={r}>{ROLES[r]}</option>)}
        </select>
        <input placeholder="Full name" value={form.name} onChange={set("name")} />
        <input placeholder="Phone number" value={form.phone} onChange={set("phone")} />
        <input type="password" placeholder="Password (8 or more characters)" value={form.password} onChange={set("password")} />
        <button>Create account</button>
      </form>
      {message && <p role="status">{message}</p>}
      <h2>All accounts</h2>
      {auth.users.map(u => (
        <p key={u.phone}>
          {u.name}, {u.phone}<br />{ROLES[u.role]}
          {u.role !== "super" && (
            <button onClick={() => auth.setActive(u.phone, !u.active)}>{u.active ? "Disable" : "Enable"}</button>
          )}
        </p>
      ))}
    </section>
  );
}
