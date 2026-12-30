// Used only when the app is opened from server.js; the GitHub Pages copy keeps data in the browser
import { useEffect, useState } from "react";

export const SERVER = typeof window !== "undefined" && window.SERVER === true;

const TOKEN = "sa-token";
let state = null, pending = 0, version = 0, queue = Promise.resolve(), timer;
const listeners = new Set();
const emit = () => listeners.forEach(f => f(state));
const headers = () => ({ "content-type": "application/json", authorization: "Bearer " + (sessionStorage.getItem(TOKEN) || "") });

async function post(path, body = {}) {
  const res = await fetch("api/" + path, { method: "POST", headers: headers(), body: JSON.stringify(body) });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}

async function refresh() {
  const started = version;
  try {
    const next = await (await fetch("api/state", { headers: headers() })).json();
    // Skip a reply that is older than a change still being saved
    if (pending || started !== version) return;
    state = next;
    emit();
  } catch {}
}

// Show the change at once, then send changes to the server one at a time
function act(body, patch) {
  version++;
  pending++;
  if (patch) { state = patch(state); emit(); }
  queue = queue.then(() => post("action", body)).catch(err => alert(err.message)).then(() => { pending--; return refresh(); });
}

const patchList = (list, key, id, change) => s => ({ ...s, [list]: s[list].map(x => (x[key] === id ? { ...x, ...change } : x)) });

function useRemote() {
  const [value, setValue] = useState(state);
  useEffect(() => {
    listeners.add(setValue);
    refresh();
    timer ||= setInterval(refresh, 2000);
    return () => listeners.delete(setValue);
  }, []);
  return value;
}

export function useRemoteStore() {
  const data = useRemote() || { drivers: [], rides: [], places: [], alerts: [], rates: {} };
  return {
    data, stats: data.stats, free: data.free, nearby: data.nearby,
    addRecord: record => act({ type: "record", record }),
    setRecord: (id, status) => act({ type: "recordStatus", id, status }),
    addRide: r => act({ type: "book", a: r.a, b: r.b, to: r.to, method: r.method, shift: r.shift }),
    addDriver: driver => act({ type: "addDriver", driver }),
    setRates: rates => act({ type: "rates", rates }, s => ({ ...s, rates })),
    setPlaces: places => act({ type: "places", places }, s => ({ ...s, places })),
    setRide: (id, change) => act({ type: "ride", id, change }, change.otp ? undefined : patchList("rides", "id", id, change)),
    setDriver: (reg, change) => act({ type: "driver", reg, change }, patchList("drivers", "reg", reg, change)),
    addAlert: alert => act({ type: "alert", alert }),
    setAlert: (id, change) => act({ type: "alertChange", id, change })
  };
}

export function useRemoteAuth() {
  const data = useRemote();
  const signIn = async (phone, password) => {
    const { token } = await post("login", { phone, password });
    sessionStorage.setItem(TOKEN, token);
    version++;
    await refresh();
  };
  return {
    loading: !data,
    user: data?.me,
    users: data?.me?.role === "super" ? data.users : data?.hasSuper ? [{ role: "super" }] : [],
    refresh,
    submit: async (creating, form) => {
      if (creating) await post("register", form);
      await signIn(form.phone, form.password);
    },
    create: async form => { await post("register", form); await refresh(); },
    logout: async () => {
      try { await post("logout"); } catch {}
      sessionStorage.removeItem(TOKEN);
      version++;
      await refresh();
    },
    setActive: (phone, active) => act({ type: "active", phone, active }, patchList("users", "phone", phone, { active }))
  };
}
