"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  Clock3,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Trash2,
  CarFront,
  Footprints,
  Bike,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { optimizeNearestNeighbor, calculateVisitMinutes, formatDuration } from "../../../lib/routecraft/planner";
import { useRoutecraftPlaces } from "./useRoutecraftPlaces";

const CURRENT_LOCATION_ID = "current-location";

function placeMatchesQuery(place, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return true;

  return [place.name, place.category, place.address, place.description].some(
    (value) => typeof value === "string" && value.toLocaleLowerCase().includes(normalizedQuery),
  );
}

export default function CreateTripForm({ userId }) {
  const router = useRouter();
  const {
    places,
    loading: savedPlacesLoading,
    error: savedPlacesError,
  } = useRoutecraftPlaces();
  const [shopPlaces, setShopPlaces] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [shopsError, setShopsError] = useState("");

  // Form states with clean initializers
  const [title, setTitle] = useState("");
  const [startId, setStartId] = useState("");
  const [startQuery, setStartQuery] = useState("");
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [startLocationLoading, setStartLocationLoading] = useState(false);
  const locationRequestId = useRef(0);
  const [stops, setStops] = useState([]);
  const [travelDate, setTravelDate] = useState("");
  const [availableHours, setAvailableHours] = useState("");
  const [transport, setTransport] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ทั้งหมด");
  const [searchQuery, setSearchQuery] = useState("");
  const [destinationMenuOpen, setDestinationMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [successNotice, setSuccessNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadShops() {
      try {
        const response = await fetch("/api/shops", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "โหลดร้านค้าไม่สำเร็จ");
        if (!Array.isArray(data.shops)) throw new Error("รูปแบบข้อมูลร้านค้าจากเซิร์ฟเวอร์ไม่ถูกต้อง");
        if (active) {
          setShopPlaces(data.shops.map((shop) => ({
            id: `shop-${shop.id}`,
            name: shop.name,
            category: "ร้านค้า",
            type: "shop",
            lat: Number(shop.lat),
            lng: Number(shop.lng),
            description: shop.description || "",
            address: shop.address || "",
            visitMinutes: 60,
            isBuiltin: false,
          })));
          setShopsError("");
        }
      } catch (loadError) {
        console.error("Unable to load shops for trip planning", loadError);
        if (active) {
          setShopPlaces([]);
          setShopsError(
            loadError instanceof Error ? loadError.message : "โหลดข้อมูลร้านค้าไม่สำเร็จ",
          );
        }
      } finally {
        if (active) setShopsLoading(false);
      }
    }

    Promise.resolve().then(() => {
      if (active) void loadShops();
    });
    return () => {
      active = false;
      locationRequestId.current += 1;
    };
  }, []);

  const routePlaces = useMemo(() => [...places, ...shopPlaces], [places, shopPlaces]);
  const placesLoading = savedPlacesLoading || shopsLoading;
  const placesError = savedPlacesError;
  const start = startId === CURRENT_LOCATION_ID
    ? currentLocation
    : routePlaces.find((place) => place.id === startId);

  // Available places: not startId and not in stops
  const availablePlaces = useMemo(() => {
    return routePlaces.filter(
      (place) => place.id !== startId && !stops.some((stop) => stop.id === place.id)
    );
  }, [routePlaces, startId, stops]);

  const filteredStartPlaces = useMemo(
    () => routePlaces
      .filter((place) => !stops.some((stop) => stop.id === place.id))
      .filter((place) => placeMatchesQuery(place, startQuery)),
    [routePlaces, startQuery, stops],
  );

  // Filtered available places based on search and category
  const filteredAvailablePlaces = useMemo(() => {
    return availablePlaces.filter((place) => {
      const matchSearch = placeMatchesQuery(place, searchQuery);

      const matchCategory =
        categoryFilter === "ทั้งหมด" ||
        (categoryFilter === "ร้านค้า" && place.type === "shop") ||
        place.category === categoryFilter ||
        (categoryFilter === "วัดและวัฒนธรรม" && (place.category === "วัดและวัฒนธรรม" || place.type === "attraction")) ||
        (categoryFilter === "ร้านอาหาร" && place.category === "ร้านอาหาร") ||
        (categoryFilter === "คาเฟ่" && place.category === "คาเฟ่");

      return matchSearch && matchCategory;
    });
  }, [availablePlaces, searchQuery, categoryFilter]);

  useEffect(() => {
    if (placesLoading || shopsLoading) return undefined;

    const searches = [
      { query: startQuery, context: "start", resultCount: filteredStartPlaces.length },
      { query: searchQuery, context: "destination", resultCount: filteredAvailablePlaces.length },
    ];
    const timers = searches
      .filter(({ query, resultCount }) => query.trim().length >= 2 && resultCount === 0)
      .map(({ query, context, resultCount }) =>
        setTimeout(async () => {
          try {
            const response = await fetch("/api/analytics/place-search", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query, context, resultCount }),
            });
            if (!response.ok) {
              const result = await response.json();
              throw new Error(result.message || "บันทึกสถิติการค้นหาไม่สำเร็จ");
            }
          } catch (analyticsError) {
            console.error("Unable to record place search analytics", analyticsError);
          }
        }, 800),
      );

    return () => timers.forEach(clearTimeout);
  }, [
    startQuery,
    filteredStartPlaces.length,
    searchQuery,
    filteredAvailablePlaces.length,
    placesLoading,
    shopsLoading,
  ]);

  function chooseStart(place) {
    locationRequestId.current += 1;
    setCurrentLocation(null);
    setStartLocationLoading(false);
    setStartId(place.id);
    setStartQuery("");
    setStartMenuOpen(false);
    setError("");
  }

  function chooseCurrentLocation() {
    const requestId = locationRequestId.current + 1;
    locationRequestId.current = requestId;
    setStartId(CURRENT_LOCATION_ID);
    setCurrentLocation(null);
    setStartQuery("");
    setStartMenuOpen(false);
    setError("");
    setStartLocationLoading(false);

    if (!navigator.geolocation) {
      setStartId("");
      setError("เบราว์เซอร์ไม่รองรับการระบุตำแหน่ง หรือเว็บไซต์ไม่ได้ใช้ HTTPS/localhost");
      return;
    }

    setStartLocationLoading(true);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (requestId !== locationRequestId.current) return;
          if (
            !Number.isFinite(coords.latitude) ||
            coords.latitude < -90 ||
            coords.latitude > 90 ||
            !Number.isFinite(coords.longitude) ||
            coords.longitude < -180 ||
            coords.longitude > 180
          ) {
            setStartId("");
            setStartLocationLoading(false);
            setError("ได้รับพิกัดตำแหน่งที่ไม่ถูกต้อง โปรดลองอีกครั้ง");
            return;
          }

          setCurrentLocation({
            id: CURRENT_LOCATION_ID,
            name: "ตำแหน่งของคุณ",
            category: "ตำแหน่งปัจจุบัน",
            type: "current-location",
            lat: coords.latitude,
            lng: coords.longitude,
            description: "พิกัดปัจจุบันจากอุปกรณ์ของคุณ",
            address: "",
            visitMinutes: 0,
            isBuiltin: false,
          });
          setStartLocationLoading(false);
          setError("");
        },
        (locationError) => {
          if (requestId !== locationRequestId.current) return;
          locationRequestId.current += 1;
          setStartId("");
          setStartLocationLoading(false);
          if (locationError.code === 1) {
            setError("ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง โปรดอนุญาตการใช้ตำแหน่งในเบราว์เซอร์");
          } else if (locationError.code === 2) {
            setError("ไม่สามารถระบุตำแหน่งของคุณได้ โปรดลองอีกครั้ง");
          } else if (locationError.code === 3) {
            setError("ใช้เวลาระบุตำแหน่งนานเกินไป โปรดลองอีกครั้ง");
          } else {
            setError("ไม่สามารถเข้าถึงตำแหน่งของคุณได้ โปรดลองอีกครั้ง");
          }
        },
        { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 },
      );
    } catch (locationError) {
      locationRequestId.current += 1;
      setStartId("");
      setStartLocationLoading(false);
      console.error("Unable to request current location", locationError);
      setError("เบราว์เซอร์ไม่สามารถเริ่มระบุตำแหน่งได้ โปรดตรวจสอบการตั้งค่าสิทธิ์");
    }
  }

  function addStop(place) {
    if (!place) {
      setError("โปรดเลือกสถานที่ที่ต้องการเพิ่มลงในแผนการเดินทาง");
      return;
    }
    setStops((current) => [...current, { ...place, visitMinutes: place.visitMinutes || 60 }]);
    setSearchQuery("");
    setDestinationMenuOpen(false);
    setError("");
    setSuccessNotice(`เพิ่ม "${place.name}" ลงในแผนแล้ว`);
    setTimeout(() => setSuccessNotice(""), 3000);
  }

  function moveStop(index, direction) {
    setStops((current) => {
      const next = [...current];
      const swapIndex = index + direction;
      if (swapIndex < 0 || swapIndex >= next.length) return current;
      [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
      return next;
    });
  }

  function removeStop(id) {
    setStops((current) => current.filter((item) => item.id !== id));
  }

  function updateDuration(id, value) {
    const minutes = Math.max(15, Math.min(480, Number(value) || 15));
    setStops((current) =>
      current.map((stop) => (stop.id === id ? { ...stop, visitMinutes: minutes } : stop))
    );
  }

  function optimize() {
    if (!start || stops.length < 2) {
      setError("โปรดเลือกจุดเริ่มต้นและมีสถานที่อย่างน้อย 2 แห่ง เพื่อจัดลำดับเส้นทาง");
      return;
    }
    const optimized = optimizeNearestNeighbor(start, stops);
    setStops(optimized);
    setError("");
    setSuccessNotice("จัดลำดับสถานที่ด้วย Nearest Neighbor ตามระยะทางโดยประมาณแล้ว (Heuristic)");
    setTimeout(() => setSuccessNotice(""), 3500);
  }

  function createTrip(event) {
    event.preventDefault();
    if (placesLoading || placesError) {
      setError("ยังโหลดข้อมูลสถานที่จากฐานข้อมูลไม่สำเร็จ โปรดลองอีกครั้ง");
      return;
    }
    if (!title.trim()) {
      setError("โปรดระบุชื่อทริปการเดินทาง");
      return;
    }
    if (startLocationLoading) {
      setError("กำลังระบุตำแหน่งของคุณ โปรดรอสักครู่");
      return;
    }
    if (!start) {
      setError("โปรดเลือกจุดเริ่มต้นของการเดินทาง");
      return;
    }
    if (!travelDate) {
      setError("โปรดเลือกวันที่เดินทาง");
      return;
    }
    if (!availableHours) {
      setError("โปรดเลือกเวลาที่มีสำหรับการเดินทาง");
      return;
    }
    if (!transport) {
      setError("โปรดเลือกรูปแบบการเดินทาง");
      return;
    }
    if (stops.length === 0) {
      setError("โปรดเพิ่มสถานที่ท่องเที่ยวหรือจุดหมายปลายทางอย่างน้อย 1 แห่ง");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chosenDate = new Date(`${travelDate}T00:00:00`);
    if (chosenDate < today) {
      setError("วันที่เดินทางต้องเป็นวันนี้หรือวันข้างหน้า");
      return;
    }

    const trip = {
      id: crypto.randomUUID(),
      title: title.trim(),
      travelDate,
      availableHours: Number(availableHours),
      transport,
      start,
      stops,
      createdAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(`routecraft.activeTrip.${userId}`, JSON.stringify(trip));
      void fetch("/api/analytics/plan-selections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: trip.id,
          placeIds: stops.map((stop) => stop.id),
        }),
        keepalive: true,
      })
        .then(async (response) => {
          if (!response.ok) {
            const result = await response.json();
            throw new Error(result.message || "บันทึกสถิติการสร้างแผนไม่สำเร็จ");
          }
        })
        .catch((analyticsError) => {
          console.error("Unable to record plan place selections", analyticsError);
        });
      setError("");
      router.push("/planner");
    } catch (storageError) {
      console.error("Unable to save trip to browser storage", storageError);
      setError("ไม่สามารถบันทึกแผนบนอุปกรณ์นี้ได้ โปรดตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
    }
  }

  const totalVisitMinutes = calculateVisitMinutes(stops);
  const availableMinutes = Number(availableHours) * 60;
  const isTimeTight = Boolean(availableHours) && totalVisitMinutes > availableMinutes * 0.85;

  return (
    <main className="rc-page">
      <div className="rc-page-top">
        <Link href="/" className="rc-back-link">
          <ArrowLeft size={16} /> กลับหน้าหลัก
        </Link>
        <span className="rc-step-indicator">
          ขั้นตอนที่ 01 <i /> สร้างและจัดเส้นทางทริป
        </span>
      </div>

      <div className="rc-form-layout">
        <form className="rc-trip-form" onSubmit={createTrip}>
          <div className="rc-page-heading">
            <div className="rc-eyebrow">
              <Compass size={14} className="rc-inline-icon" /> CREATE YOUR JOURNEY
            </div>
            <h1>สร้างแผนการเดินทางใหม่</h1>
            <p>กำหนดจุดเริ่มต้น เพิ่มสถานที่ที่อยากแวะ จัดลำดับเส้นทาง และตรวจสอบเวลาในวันเดียว</p>
          </div>

          {error && (
            <div className="rc-form-alert" role="alert">
              <AlertCircle size={17} /> <span>{error}</span>
            </div>
          )}

          {placesLoading && <p className="rc-loading-state">กำลังโหลดสถานที่และร้านค้าจาก TiDB...</p>}
          {placesError && (
            <div className="rc-form-alert" role="alert">
              <AlertCircle size={17} /> <span>{placesError}</span>
            </div>
          )}
          {shopsError && (
            <div className="rc-form-alert" role="alert">
              <AlertCircle size={17} /> <span>โหลดร้านค้าสำหรับค้นหาไม่สำเร็จ: {shopsError}</span>
            </div>
          )}

          {successNotice && (
            <div className="rc-success-alert" role="status">
              <CheckCircle2 size={17} /> <span>{successNotice}</span>
            </div>
          )}

          {/* Section 1: Trip Basic Info */}
          <section className="rc-form-section">
            <div className="rc-form-section-title">
              <span>01</span>
              <div>
                <h2>ข้อมูลการเดินทาง</h2>
                <p>กำหนดชื่อทริป วันที่ เวลาที่มี และยานพาหนะ</p>
              </div>
            </div>

            <label className="rc-field">
              <span className="rc-field-label">ชื่อทริปการเดินทาง</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="เช่น ทริปวันเดียวเที่ยววัดสวยและคาเฟ่พระนคร"
                maxLength={80}
                required
              />
            </label>

            <div className="rc-form-row">
              <label className="rc-field">
                <span className="rc-field-label">
                  <CalendarDays size={15} /> วันที่เดินทาง
                </span>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(event) => setTravelDate(event.target.value)}
                  required
                />
              </label>

              <label className="rc-field">
                <span className="rc-field-label">
                  <Clock3 size={15} /> เวลาที่มีสำหรับการเดินทาง
                </span>
                <select
                  value={availableHours}
                  onChange={(event) => setAvailableHours(event.target.value)}
                  required
                >
                  <option value="" disabled>-- เลือกระยะเวลา --</option>
                  {[3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 24].map((hours) => (
                    <option key={hours} value={hours}>
                      {hours} ชั่วโมง ({hours * 60} นาที)
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Transport Mode Selection */}
            <div className="rc-field">
              <span className="rc-field-label">รูปแบบการเดินทาง</span>
              <div className="rc-transport-selector">
                <button
                  type="button"
                  aria-pressed={transport === "driving"}
                  className={`rc-transport-btn ${transport === "driving" ? "active" : ""}`}
                  onClick={() => setTransport("driving")}
                >
                  <CarFront size={18} />
                  <span>รถยนต์ (Driving)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={transport === "walking"}
                  className={`rc-transport-btn ${transport === "walking" ? "active" : ""}`}
                  onClick={() => setTransport("walking")}
                >
                  <Footprints size={18} />
                  <span>เดินเท้า (Walking)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={transport === "cycling"}
                  className={`rc-transport-btn ${transport === "cycling" ? "active" : ""}`}
                  onClick={() => setTransport("cycling")}
                >
                  <Bike size={18} />
                  <span>จักรยาน (Cycling)</span>
                </button>
              </div>
            </div>
          </section>

          {/* Section 2: Route & Stops */}
          <section className="rc-form-section rc-destinations-section">
            <div className="rc-form-section-title">
              <span>02</span>
              <div>
                <h2>เส้นทางและจุดหมาย</h2>
                <p>เลือกจุดเริ่มต้นและเพิ่มสถานที่ปลายทางหลายแห่ง</p>
              </div>
            </div>

            {/* Starting Point */}
            <div
              className="rc-field rc-start-search-field"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setStartMenuOpen(false);
              }}
            >
              <span className="rc-field-label">
                <MapPin size={15} /> จุดเริ่มต้นการเดินทาง (Starting Point)
              </span>
              <div className="rc-start-search-wrap">
                <Search size={15} className="rc-search-icon" />
                <input
                  type="search"
                  role="combobox"
                  aria-label="ค้นหาจุดเริ่มต้น ร้านค้า หรือใช้ตำแหน่งของคุณ"
                  aria-autocomplete="list"
                  aria-haspopup="listbox"
                  aria-expanded={startMenuOpen}
                  aria-controls="rc-start-place-options"
                  autoComplete="off"
                  placeholder="ค้นหาจุดเริ่มต้นหรือร้านค้า..."
                  value={start ? start.name : startQuery}
                  aria-busy={startLocationLoading}
                  onFocus={() => setStartMenuOpen(true)}
                  onChange={(event) => {
                    locationRequestId.current += 1;
                    setCurrentLocation(null);
                    setStartLocationLoading(false);
                    setStartId("");
                    setStartQuery(event.target.value);
                    setStartMenuOpen(true);
                    setError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setStartMenuOpen(false);
                    if (event.key === "Enter" && startMenuOpen && !startQuery.trim()) {
                      event.preventDefault();
                      chooseCurrentLocation();
                    } else if (event.key === "Enter" && startMenuOpen && filteredStartPlaces.length) {
                      event.preventDefault();
                      chooseStart(filteredStartPlaces[0]);
                    }
                  }}
                  required
                />
                {startMenuOpen && (
                  <div className="rc-start-search-options" id="rc-start-place-options" role="listbox">
                    <button
                      type="button"
                      role="option"
                      aria-selected={startId === CURRENT_LOCATION_ID}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={chooseCurrentLocation}
                    >
                      <span><MapPin size={14} /></span>
                      <span>ตำแหน่งของคุณ</span>
                      <small>ใช้พิกัดกับ OSRM</small>
                    </button>
                    {filteredStartPlaces.length === 0 ? (
                      <p className="rc-start-search-empty" role="status">ไม่พบสถานที่หรือร้านค้าที่ตรงกัน</p>
                    ) : (
                      <>
                        {filteredStartPlaces.slice(0, 20).map((place) => (
                          <button
                            type="button"
                            role="option"
                            aria-selected={place.id === startId}
                            key={place.id}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => chooseStart(place)}
                          >
                            <span>{place.type === "shop" ? "🍴" : <MapPin size={14} />}</span>
                            <span>{place.name}</span>
                            <small>{place.category}</small>
                          </button>
                        ))}
                        {filteredStartPlaces.length > 20 && (
                          <p className="rc-start-search-empty">แสดง 20 รายการแรก พิมพ์เพิ่มเพื่อกรองผลลัพธ์</p>
                        )}
                      </>
                    )}
                  </div>
                )}
                {startLocationLoading && (
                  <p className="rc-start-search-empty" role="status">กำลังระบุตำแหน่งของคุณ...</p>
                )}
                {start?.type === "current-location" && (
                  <p className="rc-start-search-empty" role="note">
                    พิกัดของคุณจะถูกส่งไปยัง OSRM Public API เพื่อคำนวณเส้นทาง
                  </p>
                )}
              </div>
            </div>

            {start && (
              <div className="rc-route-point rc-route-start">
                <span className="rc-route-dot start" />
                <div className="rc-stop-name">
                  <small>จุดเริ่มต้น (START)</small>
                  <strong>{start.name}</strong>
                  <span className="rc-stop-desc">{start.description}</span>
                </div>
                <span className="rc-route-ordinal">START</span>
              </div>
            )}

            {/* Destination Add Selector with Category Tabs & Search */}
            <div className="rc-add-box">
              <div className="rc-add-box-header">
                <span className="rc-field-label">ค้นหาและเพิ่มสถานที่ท่องเที่ยว</span>
                <div className="rc-category-pills">
                  {["ทั้งหมด", "วัดและวัฒนธรรม", "ร้านอาหาร", "คาเฟ่", "ช้อปปิ้ง", "ร้านค้า"].map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      className={`rc-category-pill ${categoryFilter === cat ? "active" : ""}`}
                      onClick={() => {
                        setCategoryFilter(cat);
                        setDestinationMenuOpen(true);
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rc-add-stop-row">
                <div
                  className="rc-search-input-wrap rc-destination-search-wrap"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setDestinationMenuOpen(false);
                    }
                  }}
                >
                  <Search size={15} className="rc-search-icon" />
                  <input
                    type="search"
                    role="combobox"
                    aria-label="ค้นหาสถานที่หรือร้านค้า"
                    aria-autocomplete="list"
                    aria-haspopup="listbox"
                    aria-expanded={destinationMenuOpen}
                    aria-controls="rc-destination-place-options"
                    autoComplete="off"
                    placeholder="ค้นหาชื่อสถานที่หรือร้านค้า..."
                    value={searchQuery}
                    onFocus={() => setDestinationMenuOpen(true)}
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      setDestinationMenuOpen(true);
                      setError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setDestinationMenuOpen(false);
                      if (event.key === "Enter" && destinationMenuOpen && filteredAvailablePlaces.length) {
                        event.preventDefault();
                        addStop(filteredAvailablePlaces[0]);
                      }
                    }}
                  />
                  {destinationMenuOpen && (
                    <div className="rc-start-search-options" id="rc-destination-place-options" role="listbox">
                      {filteredAvailablePlaces.length === 0 ? (
                        <p className="rc-start-search-empty" role="status">ไม่พบสถานที่หรือร้านค้าที่ตรงกัน</p>
                      ) : (
                        <>
                          {filteredAvailablePlaces.slice(0, 20).map((place) => (
                            <button
                              type="button"
                              role="option"
                              aria-selected="false"
                              key={place.id}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => addStop(place)}
                            >
                              <span>{place.type === "shop" ? "🍴" : <MapPin size={14} />}</span>
                              <span>{place.name}</span>
                              <small>{place.category}</small>
                            </button>
                          ))}
                          {filteredAvailablePlaces.length > 20 && (
                            <p className="rc-start-search-empty">แสดง 20 รายการแรก พิมพ์เพิ่มเพื่อกรองผลลัพธ์</p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Suggestion Chips */}
              <div className="rc-quick-chips">
                <span className="rc-quick-label">สถานที่ยอดนิยม:</span>
                {availablePlaces.slice(0, 5).map((place) => (
                  <button
                    type="button"
                    key={place.id}
                    className="rc-chip"
                    onClick={() => addStop(place)}
                  >
                    + {place.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Itinerary Stops List */}
            <div className="rc-stops-header">
              <h3>
                รายการจุดแวะในแผน <span>({stops.length} สถานที่)</span>
              </h3>
              {stops.length >= 2 && (
                <button type="button" className="rc-optimize-link" onClick={optimize}>
                  <Sparkles size={15} /> จัดลำดับเส้นทางอัตโนมัติ (Nearest Neighbor)
                </button>
              )}
            </div>

            <div className="rc-stop-list">
              {!stops.length && (
                <div className="rc-empty-stops">
                  ยังไม่มีจุดหมายในแผน · ค้นหาและเลือกรายการจากด้านบนเพื่อเพิ่มลงในแผน
                </div>
              )}

              {stops.map((stop, index) => (
                <div className="rc-route-point" key={stop.id}>
                  <span className="rc-route-dot">{index + 1}</span>
                  <div className="rc-stop-name">
                    <small>
                      จุดที่ {String(index + 1).padStart(2, "0")} · {stop.category}
                    </small>
                    <strong>{stop.name}</strong>
                    <span className="rc-stop-desc">{stop.description}</span>
                  </div>

                  <label className="rc-duration-field" title="กำหนดเวลาเที่ยวชม">
                    <Clock3 size={13} />
                    <input
                      aria-label={`เวลาเที่ยวชม ${stop.name}`}
                      type="number"
                      min="15"
                      max="480"
                      step="15"
                      value={stop.visitMinutes}
                      required
                      onChange={(event) => updateDuration(stop.id, event.target.value)}
                    />
                    <span>นาที</span>
                  </label>

                  <div className="rc-stop-controls">
                    <button
                      type="button"
                      aria-label={`เลื่อน ${stop.name} ขึ้น`}
                      disabled={index === 0}
                      onClick={() => moveStop(index, -1)}
                      title="เลื่อนขึ้น"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`เลื่อน ${stop.name} ลง`}
                      disabled={index === stops.length - 1}
                      onClick={() => moveStop(index, 1)}
                      title="เลื่อนลง"
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`ลบ ${stop.name}`}
                      onClick={() => removeStop(stop.id)}
                      title="ลบสถานที่นี้"
                      className="rc-delete-stop-btn"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Form Submit & Summary */}
          <div className="rc-form-submit-card">
            <div className="rc-form-submit-stats">
              <span>
                รวมเวลาเที่ยวชม: <strong>{stops.length ? formatDuration(totalVisitMinutes) : "ยังไม่ได้เพิ่มจุดหมาย"}</strong>
              </span>
              <span>
                เวลาทั้งหมดที่มี: <strong>{availableHours ? `${availableHours} ชั่วโมง` : "ยังไม่ได้ระบุ"}</strong>
              </span>
              {isTimeTight && (
                <span className="rc-warning-inline">
                  ⚠️ เวลาเที่ยวชมใกล้หรือเกินเวลาที่มี (ยังไม่รวมเวลาเดินทาง)
                </span>
              )}
            </div>

            <div className="rc-form-submit-actions">
              <button className="rc-button rc-button-primary rc-submit-large" type="submit">
                สร้างแผนการเดินทาง &amp; ดูแดชบอร์ด <span>→</span>
              </button>
            </div>
          </div>
        </form>

      </div>
    </main>
  );
}
