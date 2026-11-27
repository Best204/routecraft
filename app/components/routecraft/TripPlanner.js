"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bookmark,
  CalendarDays,
  CarFront,
  Check,
  Clock3,
  Coffee,
  Footprints,
  Bike,
  MapPin,
  Plus,
  RefreshCw,
  Route,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  AlertTriangle,
  FolderOpen,
  HelpCircle,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import {
  calculateVisitMinutes,
  distanceKm,
  formatDuration,
  optimizeNearestNeighbor,
  generateTripTimeline,
} from "../../../lib/routecraft/planner";
import { calculateRoute } from "../../../lib/routecraft/routingProvider";
import { hasPermission } from "../../../lib/permissions";
import RouteMap from "./RouteMap";
import { PlaceReviewButton } from "./PlaceReviews";
import { useRoutecraftPlaces } from "./useRoutecraftPlaces";

function readJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (e) {
    console.error("Error reading JSON from localStorage", e);
    return fallback;
  }
}

function validPlace(place) {
  return Boolean(
    place &&
      typeof place.id === "string" &&
      typeof place.name === "string" &&
      Number.isFinite(place.lat) &&
      place.lat >= -90 &&
      place.lat <= 90 &&
      Number.isFinite(place.lng) &&
      place.lng >= -180 &&
      place.lng <= 180
  );
}

function validTrip(value) {
  return Boolean(
    value &&
      typeof value.id === "string" &&
      typeof value.title === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value.travelDate) &&
      Number.isFinite(value.availableHours) &&
      value.availableHours > 0 &&
      ["driving", "walking", "cycling"].includes(value.transport) &&
      validPlace(value.start) &&
      Array.isArray(value.stops) &&
      value.stops.every((stop) => validPlace(stop) && Number.isFinite(stop.visitMinutes))
  );
}

const recommendationIcons = {
  คาเฟ่: Coffee,
  ร้านอาหาร: Utensils,
  ตลาด: ShoppingBag,
  "วัดและวัฒนธรรม": MapPin,
  สถานที่ท่องเที่ยว: Sparkles,
  ช้อปปิ้ง: ShoppingBag,
  ธรรมชาติ: Sparkles,
};

export default function TripPlanner({ userId, userRole }) {
  const savedTripsKey = `routecraft.savedTrips.${userId}`;
  const activeTripKey = `routecraft.activeTrip.${userId}`;
  const canSaveTrips = hasPermission(userRole, "routecraft:save");
  const canManagePlaces = hasPermission(userRole, "routecraft:places:manage");
  const { places, loading: placesLoading, error: placesError } = useRoutecraftPlaces();
  const [trip, setTrip] = useState(null);
  const tripRef = useRef(null);
  const [route, setRoute] = useState({
    legs: [],
    distanceKm: 0,
    travelMinutes: 0,
    source: "estimate",
    signature: "",
  });
  const [savedTrips, setSavedTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recommendationCategory, setRecommendationCategory] = useState("ทั้งหมด");
  const [showTimeline, setShowTimeline] = useState(false);

  // Load this user's active trip and saved trips from localStorage on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const storedTrip = readJson(activeTripKey, null);
        const storedTrips = readJson(savedTripsKey, []);
        if (storedTrip && validTrip(storedTrip)) {
          tripRef.current = storedTrip;
          setTrip(storedTrip);
        } else if (storedTrip) {
          throw new Error("แผนการเดินทางที่บันทึกมีข้อมูลไม่ถูกต้อง");
        }

        if (Array.isArray(storedTrips)) {
          setSavedTrips(storedTrips.filter(validTrip));
        }

      } catch (storageError) {
        console.error("Unable to load trip data", storageError);
        setError("ไม่สามารถโหลดข้อมูลทริปได้ โปรดลองสร้างแผนการเดินทางใหม่");
      } finally {
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [activeTripKey, savedTripsKey]);

  // Compute route signature to trigger recalculation when trip places or transport change
  const routeSignature = trip
    ? `${trip.transport}|${trip.start.lat},${trip.start.lng}|${trip.stops.map((stop) => `${stop.id}:${stop.lat},${stop.lng}`).join("|")}`
    : "";

  const routeLoading = Boolean(trip && route.signature !== routeSignature);

  useEffect(() => {
    if (!trip) return;
    let active = true;

    calculateRoute([trip.start, ...trip.stops], trip.transport)
      .then((result) => {
        if (active) setRoute({ ...result, signature: routeSignature });
      })
      .catch((routeError) => {
        console.error("Unable to calculate trip route", routeError);
        if (active) setError("คำนวณเส้นทางผ่าน Routing API ไม่สำเร็จ ระบบจะใช้ระยะทางประมาณการแทน");
      });

    return () => {
      active = false;
    };
  }, [routeSignature, trip]);

  const isTripSaved = Boolean(trip && savedTrips.some((item) => item.id === trip.id));
  const plannedIds = useMemo(
    () => new Set([trip?.start?.id, ...(trip?.stops || []).map((stop) => stop.id)]),
    [trip]
  );

  // Recommended places nearby the trip path / last stop
  const nearbyPlaces = useMemo(() => {
    if (!trip) return [];
    const lastStop = trip.stops.at(-1) || trip.start;

    return places
      .filter((place) => !plannedIds.has(place.id))
      .map((place) => ({
        ...place,
        distFromLast: distanceKm(lastStop, place),
      }))
      .filter((place) => {
        if (recommendationCategory === "ทั้งหมด") return true;
        if (recommendationCategory === "สถานที่ท่องเที่ยว")
          return place.category === "วัดและวัฒนธรรม" || place.category === "สถานที่ท่องเที่ยว" || place.type === "attraction";
        if (recommendationCategory === "ร้านอาหาร")
          return place.category === "ร้านอาหาร" || place.type === "restaurant";
        if (recommendationCategory === "คาเฟ่")
          return place.category === "คาเฟ่" || place.type === "cafe";
        return place.category === recommendationCategory;
      })
      .sort((a, b) => a.distFromLast - b.distFromLast)
      .slice(0, 6);
  }, [places, plannedIds, trip, recommendationCategory]);

  const visitMinutes = trip ? calculateVisitMinutes(trip.stops) : 0;
  const totalMinutes = Math.round(route.travelMinutes + visitMinutes);
  const availableMinutes = trip ? trip.availableHours * 60 : 480;
  const timePercentage = Math.min(100, Math.round((totalMinutes / availableMinutes) * 100));
  const isOverBudget = trip && !routeLoading && totalMinutes > availableMinutes;
  const overMinutes = isOverBudget ? totalMinutes - availableMinutes : 0;

  // Timeline simulation
  const timeline = useMemo(() => {
    if (!trip) return [];
    return generateTripTimeline(trip.start, trip.stops, route.legs, "09:00");
  }, [trip, route.legs]);

  const updateTrip = useCallback((update) => {
    const current = tripRef.current;
    if (!current) return;
    const next = typeof update === "function" ? update(current) : { ...current, ...update };
    try {
      window.localStorage.setItem(activeTripKey, JSON.stringify(next));
      tripRef.current = next;
      setTrip(next);
    } catch (storageError) {
      console.error("Unable to update trip", storageError);
      setError("ไม่สามารถบันทึกการเปลี่ยนแปลงลงในเบราว์เซอร์ได้");
    }
  }, [activeTripKey]);

  function moveStop(index, direction) {
    updateTrip((current) => {
      const stops = [...current.stops];
      const target = index + direction;
      if (target < 0 || target >= stops.length) return current;
      [stops[index], stops[target]] = [stops[target], stops[index]];
      return { ...current, stops };
    });
  }

  function removeStop(id) {
    updateTrip((current) => ({
      ...current,
      stops: current.stops.filter((stop) => stop.id !== id),
    }));
    setNotice("นำสถานที่ออกจากแผนการเดินทางแล้ว");
    setTimeout(() => setNotice(""), 3000);
  }

  function addRecommended(place) {
    updateTrip((current) => ({
      ...current,
      stops: [...current.stops, { ...place, visitMinutes: place.visitMinutes || 60 }],
    }));
    setNotice(`เพิ่ม "${place.name}" ลงในแผนแล้ว และคำนวณเส้นทางใหม่`);
    setTimeout(() => setNotice(""), 3000);
  }

  function optimize() {
    updateTrip((current) => ({
      ...current,
      stops: optimizeNearestNeighbor(current.start, current.stops),
    }));
    setNotice("จัดลำดับสถานที่ด้วย Nearest Neighbor ตามระยะทางโดยประมาณแล้ว (Heuristic)");
    setTimeout(() => setNotice(""), 3500);
  }

  function saveTrip() {
    if (!canSaveTrips) {
      setError("บัญชีนี้ไม่มีสิทธิ์บันทึกทริป");
      return;
    }
    try {
      const currentSaved = readJson(savedTripsKey, []);
      const next = [...currentSaved.filter((item) => item.id !== trip.id), trip];
      window.localStorage.setItem(savedTripsKey, JSON.stringify(next));
      setSavedTrips(next);
      window.dispatchEvent(new Event("storage"));
      setNotice("บันทึกแผนการเดินทางไว้ในเบราว์เซอร์ของบัญชีนี้แล้ว");
      setTimeout(() => setNotice(""), 3500);
    } catch (storageError) {
      console.error("Unable to save trip", storageError);
      setError("ไม่สามารถบันทึกแผนได้ โปรดตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
    }
  }

  function deleteCurrentSavedTrip() {
    try {
      const currentSaved = readJson(savedTripsKey, []);
      const next = currentSaved.filter((item) => item.id !== trip.id);
      window.localStorage.setItem(savedTripsKey, JSON.stringify(next));
      setSavedTrips(next);
      window.dispatchEvent(new Event("storage"));
      setNotice("นำแผนนี้ออกจากรายการที่บันทึกแล้ว");
      setTimeout(() => setNotice(""), 3000);
    } catch (storageError) {
      console.error("Unable to remove saved trip", storageError);
      setError("ไม่สามารถลบแผนที่บันทึกได้");
    }
  }

  function openSavedTrip(savedTrip) {
    if (!validTrip(savedTrip)) {
      setError("ข้อมูลแผนที่บันทึกไม่สมบูรณ์");
      return;
    }
    try {
      window.localStorage.setItem(activeTripKey, JSON.stringify(savedTrip));
      tripRef.current = savedTrip;
      setTrip(savedTrip);
      setNotice(`เปิดแผน “${savedTrip.title}” เรียบร้อยแล้ว`);
      setError("");
      setTimeout(() => setNotice(""), 3000);
    } catch (storageError) {
      console.error("Unable to open saved trip", storageError);
      setError("ไม่สามารถเปิดแผนที่บันทึกได้");
    }
  }

  function removeSavedTripItem(id) {
    try {
      const currentSaved = readJson(savedTripsKey, []);
      const next = currentSaved.filter((item) => item.id !== id);
      window.localStorage.setItem(savedTripsKey, JSON.stringify(next));
      setSavedTrips(next);
      window.dispatchEvent(new Event("storage"));
      setNotice("ลบแผนที่บันทึกแล้ว");
      setTimeout(() => setNotice(""), 3000);
    } catch (storageError) {
      console.error("Unable to remove saved trip", storageError);
      setError("ไม่สามารถลบแผนที่บันทึกได้");
    }
  }

  if (loading || placesLoading) {
    return (
      <main className="rc-page">
        <p className="rc-loading-state">กำลังโหลดแผนการเดินทางและสถานที่จาก TiDB…</p>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="rc-page">
        <div className="rc-empty-planner">
          {placesError && (
            <div className="rc-form-alert" role="alert">
              <AlertTriangle size={16} /> <span>{placesError}</span>
            </div>
          )}
          <span className="rc-feature-icon">
            <Route size={28} />
          </span>
          <h1>ยังไม่มีแผนการเดินทาง</h1>
          <p>เริ่มต้นสร้างทริปแรกของคุณ เลือกจุดเริ่มต้นและสถานที่ที่อยากแวะ</p>
          <Link className="rc-button rc-button-primary" href="/create-trip">
            เริ่มสร้างแผนทริป <span>→</span>
          </Link>
        </div>
        <section className="rc-empty-review-section" aria-labelledby="rc-empty-review-title">
          <div className="rc-section-heading">
            <div>
              <div className="rc-eyebrow">PLACE REVIEWS</div>
              <h2 id="rc-empty-review-title">อ่านและเขียนรีวิวสถานที่</h2>
            </div>
            <p>แบ่งปันประสบการณ์จริงเพื่อช่วยให้คนอื่นวางแผนเที่ยวได้ง่ายขึ้น</p>
          </div>
          <div className="rc-empty-review-grid">
            {places
              .filter((place) => place.isBuiltin)
              .sort((a, b) => b.reviewCount - a.reviewCount)
              .slice(0, 6)
              .map((place) => (
                <article className="rc-empty-review-card" key={place.id}>
                  <strong>{place.name}</strong>
                  <span>{place.category}</span>
                  <PlaceReviewButton place={place} userRole={userRole} />
                </article>
              ))}
          </div>
        </section>
      </main>
    );
  }

  const transportMeta = {
    driving: { label: "รถยนต์", icon: CarFront },
    walking: { label: "เดินเท้า", icon: Footprints },
    cycling: { label: "จักรยาน", icon: Bike },
  }[trip.transport] || { label: "รถยนต์", icon: CarFront };
  const travelTimeLabel = {
    driving: "เวลาเดินทางบนถนน",
    walking: "เวลาเดินเท้าโดยประมาณ",
    cycling: "เวลาปั่นจักรยานโดยประมาณ",
  }[trip.transport] || "เวลาเดินทางโดยประมาณ";
  const routeDescription = route.source === "OSRM Live"
    ? trip.transport === "driving"
      ? "(เส้นทางจริงจาก OSRM)"
      : "(ระยะทางจาก OSRM · เวลาเดินทางอิงความเร็วเฉลี่ย)"
    : "(ระยะทางและเวลาโดยประมาณ)";

  const TransportIcon = transportMeta.icon;

  return (
    <main className="rc-planner-page">
      {/* Top Breadcrumb & Status */}
      <div className="rc-planner-top">
        <Link href="/create-trip" className="rc-back-link">
          <ArrowLeft size={15} /> แก้ไขข้อมูลทริป
        </Link>
        <div className="rc-planner-meta-chips">
          <span className="rc-trip-date">
            <CalendarDays size={14} />
            {new Date(`${trip.travelDate}T00:00:00`).toLocaleDateString("th-TH", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
          <span className="rc-transport-tag">
            <TransportIcon size={14} /> {transportMeta.label}
          </span>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rc-form-alert" role="alert">
          <AlertTriangle size={16} /> <span>{error}</span>
        </div>
      )}
      {placesError && (
        <div className="rc-form-alert" role="alert">
          <AlertTriangle size={16} /> <span>{placesError}</span>
        </div>
      )}
      {notice && (
        <div className="rc-success-alert" role="status">
          <Check size={16} /> <span>{notice}</span>
        </div>
      )}

      {/* Dashboard Header Bar */}
      <div className="rc-dashboard-heading">
        <div>
          <div className="rc-eyebrow">
            BANGKOK MULTI-DESTINATION TRIP PLANNER
          </div>
          <h1>{trip.title}</h1>
          <div className="rc-heading-meta">
            <span>
              <MapPin size={14} className="rc-inline-icon" /> {trip.stops.length} จุดหมายปลายทาง
            </span>
            <span className="rc-heading-dot" />
            <span>
              <Clock3 size={14} className="rc-inline-icon" /> เวลาที่มี {trip.availableHours} ชั่วโมง
            </span>
            <span className="rc-heading-dot" />
            <span>
              <Route size={14} className="rc-inline-icon" /> ระยะทางรวม {route.distanceKm.toFixed(1)} กม.
            </span>
          </div>
        </div>

        {/* RBAC Actions Header */}
        <div className="rc-dashboard-actions">
          <button
            className="rc-button rc-button-outline"
            type="button"
            onClick={optimize}
            title="จัดลำดับสถานที่ด้วย Nearest Neighbor อัตโนมัติ"
          >
            <RefreshCw size={15} /> จัดเส้นทางใหม่
          </button>

          {/* Save actions */}
          {canSaveTrips ? (
            <div className="rc-save-actions-group">
              <button
                className={`rc-button ${isTripSaved ? "rc-button-saved" : "rc-button-primary"}`}
                type="button"
                onClick={saveTrip}
              >
                {isTripSaved ? <Check size={16} /> : <Bookmark size={16} />}
                {isTripSaved ? "อัปเดตแผนที่บันทึก" : "บันทึกแผนไว้ในอุปกรณ์นี้"}
              </button>
              {isTripSaved && (
                <button
                  className="rc-button rc-button-outline rc-btn-danger"
                  type="button"
                  onClick={deleteCurrentSavedTrip}
                  title="ลบแผนนี้ออกจากที่บันทึก"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ) : (
            <div className="rc-save-permission-hint" title="บัญชีนี้ไม่มีสิทธิ์บันทึกทริป">
              <Bookmark size={14} /> <span>ไม่มีสิทธิ์บันทึกแผน</span>
            </div>
          )}

          {canManagePlaces && (
            <Link className="rc-button rc-button-outline rc-btn-admin" href="/places-admin">
              จัดการสถานที่
            </Link>
          )}
        </div>
      </div>

      {/* 3-COLUMN MAIN DASHBOARD LAYOUT (Desktop-First 1440px) */}
      <div className="rc-planner-grid">
        {/* ================= COLUMN 1 (LEFT): Itinerary Stops ================= */}
        <section className="rc-panel rc-itinerary-panel">
          <div className="rc-panel-heading">
            <div>
              <div className="rc-eyebrow">ITINERARY STOPS</div>
              <h2>
                ลำดับสถานที่ <span>({trip.stops.length})</span>
              </h2>
            </div>
            <div className="rc-itinerary-view-toggles">
              <button
                type="button"
                className={`rc-small-toggle ${!showTimeline ? "active" : ""}`}
                onClick={() => setShowTimeline(false)}
                title="มุมมองจัดลำดับ"
              >
                <SlidersHorizontal size={13} /> ลำดับ
              </button>
              <button
                type="button"
                className={`rc-small-toggle ${showTimeline ? "active" : ""}`}
                onClick={() => setShowTimeline(true)}
                title="มุมมองไทม์ไลน์เวลา"
              >
                <Eye size={13} /> ไทม์ไลน์
              </button>
            </div>
          </div>

          {/* Regular List View */}
          {!showTimeline ? (
            <div className="rc-itinerary-list">
              {/* Start Point */}
              <div className="rc-itinerary-item rc-itinerary-start">
                <span className="rc-map-dot start">S</span>
                <div className="rc-itinerary-text">
                  <small>จุดเริ่มต้น (START)</small>
                  <strong>{trip.start.name}</strong>
                  <span className="rc-address-text">{trip.start.category}</span>
                </div>
              </div>

              {!trip.stops.length && (
                <p className="rc-empty-stops">
                  ไม่มีจุดแวะในแผนแล้ว สามารถเพิ่มได้จากสถานที่แนะนำในคอลัมน์ขวา
                </p>
              )}

              {/* Waypoint Stops */}
              {trip.stops.map((stop, index) => (
                <div className="rc-itinerary-item" key={stop.id}>
                  <span className="rc-map-dot">{index + 1}</span>
                  <div className="rc-itinerary-text">
                    <small>
                      จุดที่ {index + 1} · {stop.category}
                    </small>
                    <strong>{stop.name}</strong>
                    <PlaceReviewButton
                      place={places.find((place) => place.id === stop.id) || stop}
                      userRole={userRole}
                    />
                    <div className="rc-visit-input-row">
                      <label className="rc-visit-input" title="ปรับเวลาเที่ยวชม">
                        <Clock3 size={12} />
                        <input
                          type="number"
                          aria-label={`เวลาเที่ยวชม ${stop.name}`}
                          min="15"
                          max="480"
                          step="15"
                          value={stop.visitMinutes}
                          required
                          onChange={(event) =>
                            updateTrip((current) => ({
                              ...current,
                              stops: current.stops.map((item) =>
                                item.id === stop.id
                                  ? { ...item, visitMinutes: Number(event.target.value) || 15 }
                                  : item
                              ),
                            }))
                          }
                        />
                        <span>นาที</span>
                      </label>
                    </div>
                  </div>

                  <div className="rc-itinerary-controls">
                    <button
                      type="button"
                      aria-label={`เลื่อน ${stop.name} ขึ้น`}
                      disabled={index === 0}
                      onClick={() => moveStop(index, -1)}
                      title="เลื่อนขึ้น"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`เลื่อน ${stop.name} ลง`}
                      disabled={index === trip.stops.length - 1}
                      onClick={() => moveStop(index, 1)}
                      title="เลื่อนลง"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`ลบ ${stop.name}`}
                      onClick={() => removeStop(stop.id)}
                      title="ลบสถานที่"
                      className="rc-delete-stop-icon"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Timeline View */
            <div className="rc-timeline-list">
              {timeline.map((item, idx) => (
                <div key={idx} className="rc-timeline-entry">
                  <div className="rc-timeline-time-badge">{item.time || item.arrivalTime}</div>
                  <div className="rc-timeline-content">
                    {item.type === "start" ? (
                      <>
                        <strong>ออกเดินทางจาก: {item.place.name}</strong>
                        <small>จุดเริ่มต้นทริป</small>
                      </>
                    ) : (
                      <>
                        <strong>{item.place.name}</strong>
                        <div className="rc-timeline-details">
                          <span>{transportMeta.label} ~{item.travelMinutes} นาที ({item.distanceKm.toFixed(1)} กม.)</span>
                          <span>แวะชม {item.visitMinutes} นาที (ออก ~{item.departureTime})</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rc-itinerary-footer">
            <Link href="/create-trip" className="rc-add-more-link">
              <Plus size={14} /> แก้ไขหรือเพิ่มสถานที่ในแผน
            </Link>
          </div>
        </section>

        {/* ================= COLUMN 2 (MIDDLE): Leaflet Interactive Map ================= */}
        <section className="rc-map-panel">
          <div className="rc-map-panel-heading">
            <div>
              <div className="rc-eyebrow">INTERACTIVE MAP</div>
              <h2>แผนที่เส้นทางการเดินทาง</h2>
            </div>
            <div className="rc-map-legend">
              <span>
                <i className="rc-legend-start" /> จุดเริ่มต้น (S)
              </span>
              <span>
                <i className="rc-legend-stop" /> จุดแวะ (1, 2, 3...)
              </span>
              <span>
                <i className="rc-legend-line" /> เส้นทางถนน
              </span>
            </div>
          </div>

          <RouteMap places={[trip.start, ...trip.stops]} legs={route.legs} loading={routeLoading} />

          <div className="rc-map-footer-bar">
            <div className="rc-routing-status">
              <span className={`rc-status-dot ${route.source === "OSRM Live" ? "online" : "fallback"}`} />
              <span>
                โหมดเส้นทาง: <strong>{route.source}</strong>{" "}
                {routeDescription}
              </span>
            </div>
            <div className="rc-map-attribution-note">
              แผนที่ © OpenStreetMap contributors
            </div>
          </div>
        </section>

        {/* ================= COLUMN 3 (RIGHT): Summary & Recommended Places ================= */}
        <aside className="rc-panel rc-summary-panel">
          {/* 1. Trip Stats Summary */}
          <div className="rc-summary-card">
            <div className="rc-panel-heading">
              <div>
                <div className="rc-eyebrow">TRIP SUMMARY</div>
                <h2>สรุปภาพรวมเวลา</h2>
              </div>
            </div>

            <div className="rc-summary-stats-box">
              <div className="rc-summary-stat">
                <span className="rc-stat-label">
                  <Route size={14} className="rc-inline-icon" /> {travelTimeLabel}
                </span>
                <strong>{routeLoading ? "กำลังคำนวณ…" : formatDuration(route.travelMinutes)}</strong>
              </div>

              <div className="rc-summary-stat">
                <span className="rc-stat-label">
                  <Clock3 size={14} className="rc-inline-icon" /> เวลาเที่ยวชมทั้งหมด
                </span>
                <strong>{formatDuration(visitMinutes)}</strong>
              </div>

              <div className="rc-summary-stat">
                <span className="rc-stat-label">
                  <MapPin size={14} className="rc-inline-icon" /> ระยะทางรวมโดยประมาณ
                </span>
                <strong>
                  {routeLoading ? "…" : `${route.distanceKm.toFixed(1)} กม.`}
                </strong>
              </div>

              <div className="rc-summary-divider" />

              <div className="rc-summary-total">
                <div>
                  <span className="rc-total-title">เวลารวมของทริป</span>
                  <small>จากเวลาที่มี {trip.availableHours} ชั่วโมง ({availableMinutes} นาที)</small>
                </div>
                <strong className={isOverBudget ? "rc-text-danger" : "rc-text-success"}>
                  {routeLoading ? "…" : formatDuration(totalMinutes)}
                </strong>
              </div>

              {/* Progress Bar */}
              <div className="rc-time-budget-bar">
                <div
                  className={`rc-time-budget-fill ${isOverBudget ? "over" : ""}`}
                  style={{ width: `${timePercentage}%` }}
                />
              </div>
            </div>

            {/* Warning Alert if over available time */}
            {isOverBudget && (
              <div className="rc-time-warning" role="alert">
                <AlertTriangle size={18} className="rc-warning-icon" />
                <div>
                  <strong>เวลาที่ใช้เกินกำหนด!</strong>
                  <p>
                    เวลารวมของทริปเกินกว่าเวลาที่คุณกำหนดไว้ {formatDuration(overMinutes)} แนะนำให้ลดจำนวนสถานที่ หรือปรับลดเวลาเที่ยวชมลง
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 2. Recommended Places (In Column 3 as required) */}
          <div className="rc-recommended-card" id="recommendations">
            <div className="rc-panel-heading">
              <div>
                <div className="rc-eyebrow">NEARBY PLACES</div>
                <h2>สถานที่แนะนำใกล้เคียง</h2>
              </div>
              <span className="rc-badge-count">{nearbyPlaces.length} แห่ง</span>
            </div>

            {/* Recommendation Category Filters */}
            <div className="rc-rec-filters">
              {["ทั้งหมด", "สถานที่ท่องเที่ยว", "ร้านอาหาร", "คาเฟ่"].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  className={`rc-rec-filter-btn ${recommendationCategory === cat ? "active" : ""}`}
                  onClick={() => setRecommendationCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Recommended Places List */}
            <div className="rc-rec-list">
              {nearbyPlaces.map((place) => {
                const Icon = recommendationIcons[place.category] || MapPin;
                return (
                  <article className="rc-rec-item" key={place.id}>
                    <div className="rc-rec-header">
                      <span className="rc-rec-icon">
                        <Icon size={14} />
                      </span>
                      <div className="rc-rec-titles">
                        <h4>{place.name}</h4>
                        <span className="rc-rec-cat-tag">
                          {place.category} · ห่าง ~{place.distFromLast.toFixed(1)} กม.
                        </span>
                      </div>
                    </div>
                    <p className="rc-rec-desc">{place.description}</p>
                    <PlaceReviewButton place={place} userRole={userRole} />
                    <div className="rc-rec-action-row">
                      <span>⏱ แนะนำ {place.visitMinutes || 60} นาที</span>
                      <button
                        type="button"
                        className="rc-add-rec-btn"
                        onClick={() => addRecommended(place)}
                        title={`เพิ่ม ${place.name} ลงในทริป`}
                      >
                        <Plus size={14} /> เพิ่มในแผน
                      </button>
                    </div>
                  </article>
                );
              })}

              {!nearbyPlaces.length && (
                <p className="rc-empty-rec">
                  ไม่มีสถานที่แนะนำเพิ่มเติมในหมวดหมู่นี้ที่ยังไม่ได้อยู่ในแผน
                </p>
              )}
            </div>
          </div>

          {/* 3. Saved Trips Section */}
          {canSaveTrips && (
            <div className="rc-saved-trips-card" id="saved-trips">
              <div className="rc-panel-heading">
                <div>
                  <div className="rc-eyebrow">SAVED TRIPS</div>
                  <h2>แผนที่บันทึกไว้ ({savedTrips.length})</h2>
                </div>
                <FolderOpen size={16} className="rc-muted-icon" />
              </div>

              {savedTrips.length > 0 ? (
                <div className="rc-saved-trips-list">
                  {savedTrips.map((item) => (
                    <div
                      key={item.id}
                      className={`rc-saved-trip-item ${item.id === trip.id ? "active-trip" : ""}`}
                    >
                      <button
                        type="button"
                        className="rc-saved-trip-open"
                        onClick={() => openSavedTrip(item)}
                        title="คลิกเพื่อเปิดแผนนี้"
                      >
                        <strong>{item.title}</strong>
                        <span>
                          {item.stops.length} จุดหมาย · {item.travelDate}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="rc-icon-button"
                        aria-label={`ลบแผน ${item.title}`}
                        onClick={() => removeSavedTripItem(item.id)}
                        title="ลบแผนนี้"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rc-empty-stops">
                  ยังไม่มีแผนที่บันทึกไว้ในเบราว์เซอร์นี้ คลิก &quot;บันทึกแผนไว้ในอุปกรณ์นี้&quot; ด้านบนเพื่อบันทึก
                </p>
              )}
            </div>
          )}

          {/* Save Permission Notice */}
          {!canSaveTrips && (
            <div className="rc-save-permission-info">
              <HelpCircle size={16} />
              <div>
                <strong>บัญชีนี้ยังบันทึกแผนการเดินทางไม่ได้</strong>
                <p>
                  โปรดติดต่อผู้ดูแลระบบเพื่อขอสิทธิ์บันทึกทริป
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Algorithm & Heuristic Disclaimer */}
      <div className="rc-planner-bottom">
        <Sparkles size={16} />
        <span>
          <strong>RouteCraft Optimization Note:</strong> การจัดลำดับสถานที่ใช้อัลกอริทึม Nearest Neighbor (Heuristic TSP) เพื่อช่วยลดระยะทางรวมโดยประมาณ ไม่รับประกันว่าเป็นเส้นทางที่สั้นที่สุดในทางคณิตศาสตร์เสมอไป เวลาและระยะทางอาจแตกต่างตามสภาพการจราจรจริง
        </span>
      </div>
    </main>
  );
}
