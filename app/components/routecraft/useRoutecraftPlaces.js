"use client";

import { useCallback, useEffect, useState } from "react";

export function useRoutecraftPlaces({ autoLoad = true } = {}) {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshPlaces = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/places", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "โหลดข้อมูลสถานที่ไม่สำเร็จ");
      }
      if (!Array.isArray(data.places)) {
        throw new Error("รูปแบบข้อมูลสถานที่จากเซิร์ฟเวอร์ไม่ถูกต้อง");
      }
      setPlaces(data.places);
      return data.places;
    } catch (loadError) {
      console.error("Unable to load places from the database", loadError);
      setPlaces([]);
      setError(
        loadError instanceof Error
          ? `ไม่สามารถโหลดข้อมูลสถานที่จากฐานข้อมูลได้: ${loadError.message}`
          : "ไม่สามารถโหลดข้อมูลสถานที่จากฐานข้อมูลได้",
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!autoLoad) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void refreshPlaces();
    });
    return () => {
      active = false;
    };
  }, [autoLoad, refreshPlaces]);

  return { places, setPlaces, loading, error, setError, refreshPlaces };
}
