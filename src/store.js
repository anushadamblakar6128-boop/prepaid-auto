import { useEffect, useState } from "react";

const KEY = "prepaid-auto";
const seed = {
  drivers: [
    { reg: "DRV-101", name: "Ravi", auto: "AP 00 XX 1101", on: true, night: true },
    { reg: "DRV-102", name: "Salma", auto: "AP 00 XX 1102", on: true, night: false },
    { reg: "DRV-103", name: "Kiran", auto: "AP 00 XX 1103", on: false, night: false }
  ],
  rides: []
};

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || seed; } catch { return seed; }
}

export function useStore() {
  const [data, setData] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }, [data]);
  const update = (list, id, key, change) =>
    setData(d => ({ ...d, [list]: d[list].map(x => (x[key] === id ? { ...x, ...change } : x)) }));
  return {
    data,
    addRide: r => setData(d => ({ ...d, rides: [...d.rides, r] })),
    setRide: (id, change) => update("rides", id, "id", change),
    setDriver: (reg, change) => update("drivers", reg, "reg", change)
  };
}
