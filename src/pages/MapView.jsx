import { useEffect, useRef, useState } from "react";
import { SHIVAMOGGA } from "../geo.js";

const HEIGHT = 280;
const project = ([lat, lng], zoom) => {
  const size = 256 * 2 ** zoom, s = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * size, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size];
};
const unproject = ([x, y], zoom) => {
  const size = 256 * 2 ** zoom;
  return [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI, (x / size) * 360 - 180];
};

// A small OpenStreetMap viewer: drag to move, + and - to zoom, tap to pick a point
export default function MapView({ markers = [], focus, onPick }) {
  const box = useRef(), drag = useRef();
  const [width, setWidth] = useState(320);
  const [zoom, setZoom] = useState(14);
  const [center, setCenter] = useState(focus || markers[0]?.pos || SHIVAMOGGA);
  useEffect(() => {
    const measure = () => setWidth(box.current.clientWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => { if (focus) { setCenter(focus); setZoom(17); } }, [focus?.[0], focus?.[1]]);

  const [cx, cy] = project(center, zoom);
  const left = cx - width / 2, top = cy - HEIGHT / 2;
  const tiles = [];
  for (let x = Math.floor(left / 256); x * 256 < left + width; x++)
    for (let y = Math.floor(top / 256); y * 256 < top + HEIGHT; y++)
      tiles.push(<img key={`${zoom}/${x}/${y}`} src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`} alt="" draggable="false" style={{ left: x * 256 - left, top: y * 256 - top }} />);

  const down = e => {
    drag.current = { x: e.clientX, y: e.clientY, cx, cy, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (d.moved) setCenter(unproject([d.cx - dx, d.cy - dy], zoom));
  };
  const up = e => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || !onPick) return;
    const r = box.current.getBoundingClientRect();
    onPick(unproject([left + e.clientX - r.left, top + e.clientY - r.top], zoom));
  };

  return (
    <div className="mapwrap">
      <div className="map" ref={box} style={{ height: HEIGHT }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current = null)}>
        {tiles}
        {markers.filter(m => m.pos).map(m => {
          const [x, y] = project(m.pos, zoom);
          return <span key={m.label} className="pin" title={m.label} style={{ left: x - left, top: y - top, background: m.color }}>{m.label[0]}</span>;
        })}
      </div>
      <div className="zoom">
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(Math.min(18, zoom + 1))}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(Math.max(10, zoom - 1))}>−</button>
      </div>
      <small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></small>
    </div>
  );
}
