import { useEffect, useState } from "react";
import { RATES } from "./rules.js";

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
  rates: RATES
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved) return seed;
    const old = seed.drivers.map(d => ({ ...d, ...saved.drivers.find(x => x.reg === d.reg) }));
    const added = saved.drivers.filter(x => !seed.drivers.some(d => d.reg === x.reg));
    const drivers = [...old, ...added].map(d => ({ ...d, auto: d.auto.replace("AP 00 XX ", "KA 14 XX ") }));
    return { ...saved, rates: saved.rates || RATES, drivers };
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
    addRide: r => setData(d => ({ ...d, rides: [...d.rides, r] })),
    addDriver: x => setData(d => ({ ...d, drivers: [...d.drivers, x] })),
    setRates: rates => setData(d => ({ ...d, rates })),
    setRide: (id, change) => update("rides", id, "id", change),
    setDriver: (reg, change) => update("drivers", reg, "reg", change)
  };
}