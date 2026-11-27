"use client";

import { useEffect, useRef, useState } from "react";

export default function RouteMap({ places = [], legs = [], loading = false }) {
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const [mapError, setMapError] = useState(false);

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function createMap() {
      const L = await import("leaflet");
      if (cancelled || !mapElement.current || mapRef.current) return;

      const map = L.map(mapElement.current, {
        scrollWheelZoom: false,
        zoomControl: false,
      }).setView([13.75, 100.52], 12);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    createMap().catch((error) => {
      console.error("Unable to initialize Leaflet map", error);
      if (!cancelled) setMapError(true);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  // Update markers, polyline route, and bounds whenever places or legs change
  useEffect(() => {
    let cancelled = false;

    async function updateMap() {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current || !layerRef.current) return;

      const map = mapRef.current;
      const layers = layerRef.current;
      layers.clearLayers();

      // Draw route polylines
      legs.forEach((leg, index) => {
        if (leg.geometry && leg.geometry.length > 1) {
          // Route shadow line for modern travel app aesthetic
          L.polyline(leg.geometry, {
            color: "#0369a1",
            weight: 6,
            opacity: 0.3,
            lineJoin: "round",
          }).addTo(layers);

          // Main route line
          L.polyline(leg.geometry, {
            color: "#0284c7",
            weight: 4,
            opacity: 0.9,
            lineJoin: "round",
          }).addTo(layers);
        }
      });

      // Place markers
      places.forEach((place, index) => {
        const isStart = index === 0;
        const markerIcon = L.divIcon({
          className: `rc-map-marker${isStart ? " rc-map-marker-start" : ""}`,
          html: `<div class="rc-marker-pin"><span>${isStart ? "S" : index}</span></div>`,
          iconSize: [36, 42],
          iconAnchor: [18, 38],
          popupAnchor: [0, -36],
        });

        const popupContent = document.createElement("div");
        popupContent.className = "rc-popup-content";

        const tag = document.createElement("span");
        tag.className = isStart ? "rc-popup-tag rc-tag-start" : "rc-popup-tag";
        tag.textContent = isStart ? "จุดเริ่มต้น (Start)" : `จุดแวะที่ ${index} · ${place.category}`;

        const title = document.createElement("strong");
        title.className = "rc-popup-title";
        title.textContent = place.name;

        popupContent.appendChild(tag);
        popupContent.appendChild(title);

        if (place.description) {
          const desc = document.createElement("p");
          desc.className = "rc-popup-desc";
          desc.textContent = place.description;
          popupContent.appendChild(desc);
        }

        const footer = document.createElement("div");
        footer.className = "rc-popup-footer";
        footer.innerHTML = `<span>⏱ แวะชม: ${place.visitMinutes || 60} นาที</span><small>${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}</small>`;
        popupContent.appendChild(footer);

        L.marker([place.lat, place.lng], { icon: markerIcon })
          .bindPopup(popupContent)
          .addTo(layers);
      });

      // Auto fit bounds
      if (places.length > 0) {
        const bounds = L.latLngBounds(places.map((place) => [place.lat, place.lng]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      }

      map.invalidateSize();
    }

    updateMap().catch((error) => {
      console.error("Unable to update map layer", error);
      if (!cancelled) setMapError(true);
    });

    return () => {
      cancelled = true;
    };
  }, [places, legs]);

  return (
    <div className="rc-map-wrap">
      <div
        className="rc-map"
        ref={mapElement}
        role="application"
        aria-label="แผนที่แสดงเส้นทางท่องเที่ยว Leaflet OpenStreetMap"
      />
      {loading && (
        <div className="rc-map-loading">
          <span className="rc-spinner" /> กำลังคำนวณเส้นทางและเวลาบนถนน…
        </div>
      )}
      {mapError && (
        <div className="rc-map-error" role="alert">
          โหลดแผนที่ไม่สำเร็จ โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือรีเฟรชหน้าเว็บ
        </div>
      )}
    </div>
  );
}
