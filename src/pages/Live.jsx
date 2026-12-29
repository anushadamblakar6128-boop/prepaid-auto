import { useEffect, useRef, useState } from "react";
import MapView from "./MapView.jsx";

export const pins = (r, t) => [
  { pos: r.a, label: t("Pickup"), color: "#136b43" },
  { pos: r.b, label: t("Destination"), color: "#c62828" },
  { pos: r.atP, label: t("Passenger"), color: "#1565c0" },
  { pos: r.atD, label: t("driver"), color: "#8a5300" }
].filter(m => m.pos);

// Sends this phone's position while a ride is active
export function useShare(store, ride, field) {
  const [blocked, setBlocked] = useState(false);
  const latest = useRef(store);
  latest.current = store;
  const id = ride && ride.status !== "completed" ? ride.id : null;
  useEffect(() => {
    if (!id) return;
    if (!navigator.geolocation) return setBlocked(true);
    let sent = 0;
    const send = p => {
      setBlocked(false);
      if (Date.now() - sent < 8000) return;
      sent = Date.now();
      latest.current.setRide(id, { [field]: [p.coords.latitude, p.coords.longitude] });
    };
    // A still phone may not report again, so also ask for its last known position
    navigator.geolocation.getCurrentPosition(send, () => {}, { maximumAge: 60000, timeout: 10000 });
    const watch = navigator.geolocation.watchPosition(send, () => setBlocked(true), { enableHighAccuracy: true });
    return () => navigator.geolocation.clearWatch(watch);
  }, [id, field]);
  return blocked;
}

export function RideMap({ ride, t, blocked }) {
  if (!ride.a) return null;
  return (
    <>
      <MapView markers={pins(ride, t)} />
      {ride.status !== "completed" && <p className="small">{t(blocked ? "Live location is off on this phone" : "Your location is shared during this ride")}</p>}
    </>
  );
}
