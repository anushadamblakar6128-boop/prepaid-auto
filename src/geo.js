// Free OpenStreetMap services, no API key. Used by both the app and server.js
export const SHIVAMOGGA = [13.9299, 75.5681];

export function straightKm([a, b], [c, d]) {
  const rad = x => (x * Math.PI) / 180;
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const isPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;

// Road distance when the route service answers, otherwise straight line x 1.3
export async function routeKm(from, to) {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=false`;
    const data = await (await fetch(url, { signal: AbortSignal.timeout(5000) })).json();
    if (data.code !== "Ok") throw new Error("No route");
    return { km: Math.round(data.routes[0].distance / 100) / 10, road: true };
  } catch {
    return { km: Math.round(straightKm(from, to) * 13) / 10, road: false };
  }
}

export async function search(query) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=5&viewbox=75.45,14.05,75.70,13.82&bounded=1&q=" + encodeURIComponent(query);
  const list = await (await fetch(url)).json();
  return list.map(p => ({ name: p.display_name.split(",").slice(0, 3).join(","), pos: [+p.lat, +p.lon] }));
}
