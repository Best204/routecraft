"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  MapPin,
  Plus,
  Trash2,
  Users,
  Shield,
  CheckCircle2,
  AlertCircle,
  Store,
  BarChart3,
} from "lucide-react";
import RoutecraftHeader from "./RoutecraftHeader";
import RoutecraftFooter from "./RoutecraftFooter";
import { hasPermission } from "../../../lib/permissions";
import { useRoutecraftPlaces } from "./useRoutecraftPlaces";

const storageKey = "routecraft.customPlaces";

export default function PlacesAdminManager({ userRole }) {
  const canManagePlaces = hasPermission(userRole, "routecraft:places:manage");
  const { places, setPlaces, loading, error, setError, refreshPlaces } = useRoutecraftPlaces({
    autoLoad: false,
  });
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Place form
  const [placeForm, setPlaceForm] = useState({
    name: "",
    category: "สถานที่ท่องเที่ยว",
    lat: "",
    lng: "",
    description: "",
    visitMinutes: "60",
    address: "",
  });

  // Import places previously saved in this browser into the shared database.
  useEffect(() => {
    let active = true;
    async function importBrowserPlaces() {
      const currentPlaces = await refreshPlaces();
      if (!active || !currentPlaces || !canManagePlaces) return;

      try {
        const storedPlaces = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
        if (!Array.isArray(storedPlaces)) {
          throw new Error("ข้อมูลสถานที่เดิมในเบราว์เซอร์ไม่ถูกต้อง");
        }

        const knownIds = new Set(currentPlaces.map((place) => place.id));
        let importedCount = 0;
        for (const place of storedPlaces) {
          if (!place || typeof place.id !== "string" || knownIds.has(place.id)) continue;
          const response = await fetch("/api/places", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(place),
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.message || "ย้ายข้อมูลสถานที่เดิมไม่สำเร็จ");
          }
          knownIds.add(data.place.id);
          importedCount += 1;
          if (active) {
            setPlaces((current) =>
              current.some((item) => item.id === data.place.id) ? current : [...current, data.place],
            );
          }
        }

        window.localStorage.removeItem(storageKey);
        if (active && importedCount > 0) {
          setNotice(`ย้ายสถานที่เดิม ${importedCount} แห่งเข้า TiDB แล้ว`);
        }
      } catch (storageError) {
        console.error("Unable to import browser places", storageError);
        if (active) {
          setError(
            storageError instanceof Error
              ? `ย้ายข้อมูลสถานที่เดิมไม่สำเร็จ: ${storageError.message}`
              : "ย้ายข้อมูลสถานที่เดิมไม่สำเร็จ",
          );
        }
      }
    }

    void importBrowserPlaces();
    return () => {
      active = false;
    };
  }, [canManagePlaces, refreshPlaces, setError, setPlaces]);

  async function addPlace(event) {
    event.preventDefault();
    if (!canManagePlaces) {
      setError("บัญชีนี้ไม่มีสิทธิ์จัดการสถานที่");
      return;
    }
    const lat = Number(placeForm.lat);
    const lng = Number(placeForm.lng);
    if (
      !placeForm.name.trim() ||
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      setError("โปรดกรอกชื่อสถานที่และพิกัดละติจูด (-90 ถึง 90) และลองจิจูด (-180 ถึง 180) ให้ถูกต้อง");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...placeForm,
          name: placeForm.name.trim(),
          lat,
          lng,
          visitMinutes: Number(placeForm.visitMinutes) || 60,
          address: placeForm.address || "",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "บันทึกสถานที่ไม่สำเร็จ");

      setPlaces((current) => [...current, data.place]);
      setError("");
      setPlaceForm({
        name: "",
        category: "สถานที่ท่องเที่ยว",
        lat: "",
        lng: "",
        description: "",
        visitMinutes: "60",
        address: "",
      });
      setNotice(`เพิ่มสถานที่ "${data.place.name}" ลง TiDB แล้ว`);
      setTimeout(() => setNotice(""), 3500);
    } catch (saveError) {
      console.error("Unable to save place to the database", saveError);
      setError(saveError instanceof Error ? saveError.message : "ไม่สามารถบันทึกข้อมูลสถานที่ได้");
    } finally {
      setSaving(false);
    }
  }

  async function removePlace(id) {
    if (!canManagePlaces) {
      setError("บัญชีนี้ไม่มีสิทธิ์จัดการสถานที่");
      return;
    }
    setDeletingId(id);
    try {
      const response = await fetch(`/api/places/${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ลบสถานที่ไม่สำเร็จ");
      setPlaces((current) => current.filter((place) => place.id !== id));
      setError("");
      setNotice("ลบสถานที่ออกจาก TiDB แล้ว");
      setTimeout(() => setNotice(""), 3000);
    } catch (deleteError) {
      console.error("Unable to delete place from the database", deleteError);
      setError(deleteError instanceof Error ? deleteError.message : "ไม่สามารถลบข้อมูลสถานที่ได้");
    } finally {
      setDeletingId("");
    }
  }

  // Preset sample coordinate helper
  function fillPreset(name, category, lat, lng, minutes, desc) {
    setPlaceForm({
      name,
      category,
      lat: String(lat),
      lng: String(lng),
      description: desc,
      visitMinutes: String(minutes),
      address: "กรุงเทพมหานคร",
    });
  }

  const builtInPlaces = places.filter((place) => place.isBuiltin);
  const customPlaces = places.filter((place) => !place.isBuiltin);

  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <main className="rc-page rc-admin-page">
        <div className="rc-page-top">
          <Link href="/planner" className="rc-back-link">
            <ArrowLeft size={15} /> กลับแดชบอร์ดแผนที่
          </Link>
          <span className="rc-admin-role-badge">
            <Shield size={14} /> สถานะผู้ใช้งานปัจจุบัน: <strong>{userRole.toUpperCase()}</strong>
          </span>
        </div>

        <div className="rc-page-heading">
          <div className="rc-eyebrow">ADMINISTRATION &amp; PLACE MANAGEMENT</div>
          <h1>ศูนย์จัดการสถานที่สำหรับ Admin</h1>
          <p>
            จัดการข้อมูลสถานที่ที่บันทึกไว้ใน TiDB ส่วนบัญชีผู้ใช้จัดการได้ที่หน้าผู้ใช้ระบบ
          </p>
        </div>

        {error && (
          <div className="rc-form-alert" role="alert">
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="rc-success-alert" role="status">
            <CheckCircle2 size={16} /> <span>{notice}</span>
          </div>
        )}

        <nav className="rc-admin-tabs" aria-label="ส่วนการจัดการระบบ">
          <Link className="rc-admin-tab-btn active" href="/places-admin" aria-current="page">
            <MapPin size={16} /> จัดการข้อมูลสถานที่ ({places.length})
          </Link>
          <Link className="rc-admin-tab-btn" href="/admin/users">
            <Users size={16} /> จัดการบัญชีผู้ใช้
          </Link>
          <Link className="rc-admin-tab-btn" href="/admin/shops">
            <Store size={16} /> คำขอร้านค้า
          </Link>
          <Link className="rc-admin-tab-btn" href="/admin/analytics">
            <BarChart3 size={16} /> สถิติแผนเที่ยว
          </Link>
        </nav>

        <div className="rc-admin-grid">
            <section className="rc-panel rc-admin-list">
              <div className="rc-panel-heading">
                <div>
                  <div className="rc-eyebrow">BUILT-IN PLACES</div>
                  <h2>สถานที่ตั้งต้น (Built-in) <span>({builtInPlaces.length})</span></h2>
                </div>
              </div>

              {loading && <p className="rc-loading-state">กำลังโหลดสถานที่จาก TiDB...</p>}
              <div className="rc-admin-places-container">
                {builtInPlaces.map((place) => (
                  <div className="rc-admin-place" key={place.id}>
                    <MapPin size={16} className="rc-place-pin-icon" />
                    <div className="rc-admin-place-text">
                      <strong>{place.name}</strong>
                      <small>
                        {place.category} · พิกัด: {place.lat}, {place.lng} · แวะชม: {place.visitMinutes} นาที
                      </small>
                      <span className="rc-place-sub">{place.description}</span>
                    </div>
                    <span className="rc-readonly-tag">ระบบตั้งต้น</span>
                  </div>
                ))}
              </div>

              {!loading && !error && places.length === 0 && (
                <p className="rc-empty-state">ยังไม่มีข้อมูลสถานที่ในฐานข้อมูล</p>
              )}

              {customPlaces.length > 0 && (
                <>
                  <div className="rc-panel-heading rc-custom-heading">
                    <div>
                      <div className="rc-eyebrow">CUSTOM PLACES</div>
                      <h2>สถานที่ที่ Admin เพิ่มเอง <span>({customPlaces.length})</span></h2>
                    </div>
                  </div>
                  <div className="rc-admin-places-container">
                    {customPlaces.map((place) => (
                      <div className="rc-admin-place" key={place.id}>
                        <MapPin size={16} className="rc-place-pin-icon custom" />
                        <div className="rc-admin-place-text">
                          <strong>{place.name}</strong>
                          <small>
                            {place.category} · พิกัด: {place.lat}, {place.lng} · แวะชม: {place.visitMinutes} นาที
                          </small>
                          <span className="rc-place-sub">{place.description}</span>
                        </div>
                        {canManagePlaces && (
                          <button
                            className="rc-icon-button"
                            type="button"
                            aria-label={`ลบ ${place.name}`}
                            onClick={() => removePlace(place.id)}
                            disabled={deletingId === place.id}
                            title="ลบสถานที่นี้"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Form Add Place */}
            <form className="rc-panel rc-admin-form" onSubmit={addPlace}>
              <div className="rc-eyebrow">NEW LOCATION</div>
              <h2>เพิ่มสถานที่ใหม่เข้าสู่ระบบ</h2>
              <p>พิกัดต้องเป็นพิกัดจริงตามมาตรฐาน WGS84</p>

              <fieldset disabled={!canManagePlaces || saving}>
                <label className="rc-field">
                  <span className="rc-field-label">ชื่อสถานที่</span>
                  <input
                    value={placeForm.name}
                    onChange={(event) => setPlaceForm({ ...placeForm, name: event.target.value })}
                    placeholder="เช่น พระบรมมหาราชวัง, คาเฟ่ริมคลอง..."
                    maxLength={80}
                    required
                  />
                </label>

                <label className="rc-field">
                  <span className="rc-field-label">ประเภทสถานที่</span>
                  <select
                    value={placeForm.category}
                    onChange={(event) => setPlaceForm({ ...placeForm, category: event.target.value })}
                  >
                    {[
                      "สถานที่ท่องเที่ยว",
                      "วัดและวัฒนธรรม",
                      "ร้านอาหาร",
                      "คาเฟ่",
                      "ธรรมชาติ",
                      "ตลาด",
                      "ช้อปปิ้ง",
                    ].map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <div className="rc-form-row">
                  <label className="rc-field">
                    <span className="rc-field-label">ละติจูด (Latitude)</span>
                    <input
                      type="number"
                      value={placeForm.lat}
                      onChange={(event) => setPlaceForm({ ...placeForm, lat: event.target.value })}
                      min="-90"
                      max="90"
                      step="any"
                      placeholder="เช่น 13.7516"
                      required
                    />
                  </label>
                  <label className="rc-field">
                    <span className="rc-field-label">ลองจิจูด (Longitude)</span>
                    <input
                      type="number"
                      value={placeForm.lng}
                      onChange={(event) => setPlaceForm({ ...placeForm, lng: event.target.value })}
                      min="-180"
                      max="180"
                      step="any"
                      placeholder="เช่น 100.4927"
                      required
                    />
                  </label>
                </div>

                {/* Quick Coordinate Presets */}
                <div className="rc-quick-coords">
                  <small>ใส่พิกัดตัวอย่างรวดเร็ว:</small>
                  <div className="rc-preset-buttons">
                    <button
                      type="button"
                      className="rc-preset-btn"
                      onClick={() =>
                        fillPreset(
                          "เสาชิงช้า (Giant Swing)",
                          "วัดและวัฒนธรรม",
                          13.7517,
                          100.5013,
                          45,
                          "แลนด์มาร์กสำคัญทางประวัติศาสตร์ หน้าวัดสุทัศนเทพวราราม"
                        )
                      }
                    >
                      + เสาชิงช้า
                    </button>
                    <button
                      type="button"
                      className="rc-preset-btn"
                      onClick={() =>
                        fillPreset(
                          "วัดเบญจมบพิตรดุสิตวนาราม",
                          "วัดและวัฒนธรรม",
                          13.7663,
                          100.5142,
                          60,
                          "วัดหินอ่อนที่มีสถาปัตยกรรมพระอุโบสถงดงามที่สุดแห่งหนึ่งในไทย"
                        )
                      }
                    >
                      + วัดเบญจมบพิตร
                    </button>
                    <button
                      type="button"
                      className="rc-preset-btn"
                      onClick={() =>
                        fillPreset(
                          "Rongros (โรงรส ท่าเตียน)",
                          "ร้านอาหาร",
                          13.7441,
                          100.4915,
                          60,
                          "ร้านอาหารไทยวิวพระปรางค์วัดอรุณ อาหารไทยรสมือจัดจ้านริมแม่น้ำ"
                        )
                      }
                    >
                      + โรงรส ท่าเตียน
                    </button>
                  </div>
                </div>

                <label className="rc-field">
                  <span className="rc-field-label">คำอธิบายสถานที่</span>
                  <input
                    value={placeForm.description}
                    onChange={(event) =>
                      setPlaceForm({ ...placeForm, description: event.target.value })
                    }
                    placeholder="จุดเด่น บรรยากาศ หรือไฮไลต์ที่น่าสนใจ..."
                    maxLength={180}
                  />
                </label>

                <label className="rc-field">
                  <span className="rc-field-label">เวลาแวะชมโดยประมาณ (นาที)</span>
                  <input
                    type="number"
                    min="15"
                    max="480"
                    step="15"
                    value={placeForm.visitMinutes}
                    onChange={(event) =>
                      setPlaceForm({ ...placeForm, visitMinutes: event.target.value })
                    }
                    required
                  />
                </label>

                <button className="rc-button rc-button-primary" type="submit">
                  <Plus size={16} /> {saving ? "กำลังบันทึก..." : "เพิ่มสถานที่"}
                </button>
              </fieldset>
            </form>
          </div>
      </main>
      <RoutecraftFooter />
    </div>
  );
}
