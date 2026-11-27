"use client";

import { useEffect, useRef, useState } from "react";

export default function ShopMap({ shops = [], onShopSelect }) {
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function createMap() {
      const L = await import("leaflet");
      if (cancelled || !mapElement.current || mapRef.current) return;

      const map = L.map(mapElement.current, { scrollWheelZoom: false }).setView([13.75, 100.52], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
    }

    createMap().catch((error) => {
      console.error("Unable to initialize the shop map", error);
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

  useEffect(() => {
    let cancelled = false;

    async function updateMap() {
      const L = await import("leaflet");
      if (cancelled || !mapRef.current || !layerRef.current) return;

      const map = mapRef.current;
      const layers = layerRef.current;
      layers.clearLayers();
      for (const shop of shops) {
        const icon = L.divIcon({
          className: "rc-shop-map-icon",
          html: '<span class="rc-shop-map-pin"><span>🍴</span></span>',
          iconSize: [42, 34],
          iconAnchor: [21, 17],
        });
        const content = document.createElement("div");
        content.className = "rc-popup-content";

        const title = document.createElement("strong");
        title.className = "rc-popup-title";
        title.textContent = shop.name;
        content.appendChild(title);

        if (shop.description) {
          const description = document.createElement("p");
          description.className = "rc-popup-desc";
          description.textContent = shop.description;
          content.appendChild(description);
        }

        if (onShopSelect) {
          const detailsButton = document.createElement("button");
          detailsButton.type = "button";
          detailsButton.className = "rc-popup-action";
          detailsButton.textContent = "ดูรายละเอียด";
          detailsButton.addEventListener("click", () => onShopSelect(shop));
          content.appendChild(detailsButton);
        }

        const marker = L.marker([shop.lat, shop.lng], { icon }).bindPopup(content);
        marker.addTo(layers);
      }

      if (shops.length) {
        map.fitBounds(L.latLngBounds(shops.map((shop) => [shop.lat, shop.lng])), {
          padding: [40, 40],
          maxZoom: 14,
        });
      } else {
        map.setView([13.75, 100.52], 11);
      }
      map.invalidateSize();
    }

    updateMap().catch((error) => {
      console.error("Unable to update the shop map", error);
      if (!cancelled) setMapError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [mapReady, onShopSelect, shops]);

  return (
    <div className="rc-shop-map-wrap">
      <div
        className="rc-shop-map"
        ref={mapElement}
        role="application"
        aria-label="แผนที่แสดงตำแหน่งร้านค้าที่ได้รับอนุมัติ"
      />
      {mapError && (
        <div className="rc-map-error" role="alert">
          โหลดแผนที่ร้านค้าไม่สำเร็จ โปรดลองรีเฟรชหน้าเว็บ
        </div>
      )}
    </div>
  );
}
