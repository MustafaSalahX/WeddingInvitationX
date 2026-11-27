'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPickerProps {
  lat: number | null;
  lng: number | null;
  venueName?: string;
  onChangeCoords: (lat: number, lng: number) => void;
}

const DEFAULT_CAIRO_LAT = 30.0074;
const DEFAULT_CAIRO_LNG = 31.4913;

function createGoldPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 're-map-pin-wrapper',
    html: `
      <div style="
        width: 34px;
        height: 34px;
        border-radius: 999px 999px 999px 0;
        transform: rotate(-45deg);
        background: linear-gradient(135deg, #8f6d4c, #c5a37b);
        border: 3px solid #fcfaf6;
        box-shadow: 0 8px 18px rgba(59,50,43,0.35);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 10px;
          height: 10px;
          border-radius: 999px;
          background: #fcfaf6;
          transform: rotate(45deg);
        "></div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
}

export default function MapPicker({
  lat,
  lng,
  venueName,
  onChangeCoords,
}: MapPickerProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChangeCoords);
  onChangeRef.current = onChangeCoords;

  const activeLat = lat ?? DEFAULT_CAIRO_LAT;
  const activeLng = lng ?? DEFAULT_CAIRO_LNG;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [activeLat, activeLng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([activeLat, activeLng], {
      draggable: true,
      icon: createGoldPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current(
        Number(pos.lat.toFixed(6)),
        Number(pos.lng.toFixed(6)),
      );
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([nextLat, nextLng]);
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once; subsequent coordinate updates are synced in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const curr = marker.getLatLng();
    if (
      Math.abs(curr.lat - activeLat) > 0.00001 ||
      Math.abs(curr.lng - activeLng) > 0.00001
    ) {
      marker.setLatLng([activeLat, activeLng]);
      map.setView([activeLat, activeLng], Math.max(map.getZoom(), 14), {
        animate: true,
      });
    }

    if (venueName) {
      marker.bindTooltip(venueName, { direction: 'top', offset: [0, -28] });
    }
  }, [activeLat, activeLng, venueName]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dfd0b8] bg-[#f7f3ed]">
      <div
        ref={containerRef}
        className="h-[260px] w-full sm:h-[300px]"
        style={{ zIndex: 1 }}
      />
    </div>
  );
}
