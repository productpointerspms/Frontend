"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// Approximate position of JJT Park, Alausa (Ikeja). Nudge these if the pin sits off the park gates.
const VENUE_POSITION: [number, number] = [6.6155, 3.3638];

export default function VenueMap({ name }: { name: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let cleanup = () => {};

    // Leaflet touches `window` on import, so load it on the client only.
    import("leaflet").then(L => {
      if (disposed) return;
      const map = L.map(element, { center: VENUE_POSITION, zoom: 16, scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);
      const icon = L.divIcon({
        className: "",
        html: '<span style="display:block;width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#5818d0;border:3px solid #fff;box-shadow:0 3px 10px rgb(0 0 0 / 35%)"></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
      });
      L.marker(VENUE_POSITION, { icon, title: name, alt: name }).addTo(map).bindPopup(`<strong>${name}</strong><br/>Alausa, Ikeja, Lagos`);
      // Wheel zoom only after the user clicks the map, so page scrolling isn't hijacked.
      map.on("focus", () => map.scrollWheelZoom.enable());
      map.on("blur", () => map.scrollWheelZoom.disable());
      cleanup = () => map.remove();
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [name]);

  return (
    <>
      <div ref={container} role="region" aria-label={`Map showing ${name}, Alausa, Ikeja`} style={{ position: "absolute", inset: 0, zIndex: 0 }} />
    </>
  );
}
