import { useEffect, useState } from "react";
import { RATES, PLACES } from "./rules.js";

const KEY = "prepaid-auto";

const driver = (number, name, on, night) => ({
  reg: "DRV-" + number, name, auto: "KA 14 XX " + (1000 + number),
  licence: "DL-SAMPLE-" + number, expiry: "2028-12-31", on, night
});

const seed = {
  drivers: [
    driver(101, "Ravi", true, true),
    driver(102, "Salma", true, false),
    driver(103, "Kiran", false, false),
    driver(104, "Manju", true, true),
    driver(105, "Lakshmi", true, false),
    driver(106, "Imran", true, true)
  ],
  rides: [],
  rates: RATES,
  fee0: true,
  places: PLACES,
  alerts: []
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved) return seed;
    const old = seed.drivers.map(d => ({ ...d, ...saved.drivers.find(x => x.reg === d.reg) }));
    const added = saved.drivers.filter(x => !seed.drivers.some(d => d.reg === x.reg));
    const drivers = [...old, ...added].map(d => ({ ...d, auto: d.auto.replace("AP 00 XX ", "KA 14 XX ") }));
    const rates = saved.rates || RATES;
    // Earlier versions added a ₹2 fee by default; remove it once
    return { ...saved, fee0: true, rates: !saved.fee0 && rates.fee === 2 ? { ...rates, fee: 0 } : rates, places: saved.places || PLACES, alerts: saved.alerts || [], drivers };
  } catch { return seed; }
}

export function useStore() {
  const [data, setData] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }, [data]);
  useEffect(() => {
    const sync = () => setData(load());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const update = (list, id, key, change) =>
    setData(d => ({ ...d, [list]: d[list].map(x => (x[key] === id ? { ...x, ...change } : x)) }));
  return {
    data,
    addRecord: r => setData(d => ({ ...d, records: [...(d.records || []).filter(x => r.kind !== "vehicle" || x.kind !== "vehicle" || x.reg !== r.reg), r] })),
    setRecord: (id, status) => setData(d => ({ ...d, records: d.records.map(x => (x.id === id ? { ...x, status } : x)) })),
    addRide: r => setData(d => ({ ...d, rides: [...d.rides, r] })),
    addDriver: x => setData(d => ({ ...d, drivers: [...d.drivers, x] })),
    setPlaces: places => setData(d => ({ ...d, places })),
    addAlert: a => setData(d => ({ ...d, alerts: [...d.alerts, a] })),
    setAlert: (id, change) => update("alerts", id, "id", change),
    setRates: rates => setData(d => ({ ...d, rates })),
    setRide: (id, change) => change.declined ? setData(d => ({ ...d, rides: d.rides.filter(r => r.id !== id) })) : update("rides", id, "id", change.status === "started" ? { status: "started" } : change),
    setDriver: (reg, change) => update("drivers", reg, "reg", change)
  };
}