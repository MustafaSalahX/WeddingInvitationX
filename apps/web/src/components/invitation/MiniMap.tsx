'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface MiniMapProps {
  lat: number;
  lng: number;
  venueName: string;
  venueArea: string;
  googleMapsUrl: string;
}

export default function MiniMap({
  lat,
  lng,
  venueName,
  venueArea,
  googleMapsUrl,
}: MiniMapProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Guard against React 19 Strict Mode double-init
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el, {
      center: [lat, lng],
      zoom: 15,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'wedding-map-pin-icon',
      html: `<div style="width:36px;height:36px;border-radius:9999px;background:linear-gradient(135deg,#8f6d4c,#c5a37b);border:3px solid #fffdf9;box-shadow:0 6px 16px rgba(59,50,43,0.35);display:grid;place-items:center;color:#fff;font-size:16px;">📍</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 34],
      popupAnchor: [0, -32],
    });

    const marker = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    const safeVenue = venueName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeArea = venueArea.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    marker.bindPopup(
      `<div dir="rtl" style="font-family:Cairo,sans-serif;text-align:center;min-width:140px;">
        <strong style="display:block;font-size:13px;color:#3b322b;">${safeVenue}</strong>
        <span style="display:block;font-size:11px;color:#74665a;margin-top:2px;">${safeArea}</span>
        <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:700;color:#8f6d4c;text-decoration:underline;">افتح في خرائط جوجل ↗</a>
      </div>`,
    );

    mapRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 250);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, venueName, venueArea, googleMapsUrl]);

  return (
    <div
      className="relative z-[1] mb-3.5 overflow-hidden rounded-2xl border"
      style={{
        borderColor: 'color-mix(in srgb, var(--champagne) 45%, transparent)',
      }}
    >
      <div
        ref={containerRef}
        className="h-48 w-full sm:h-56"
        aria-label={`خريطة موقع ${venueName}`}
      />
    </div>
  );
}
