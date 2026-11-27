"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  MapPin,
  ShieldCheck,
  Store,
  UsersRound,
  SearchX,
} from "lucide-react";

export default function PlaceSearchAnalytics() {
  const [days, setDays] = useState(7);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (isActive) => {
    if (!isActive()) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/analytics/place-search?days=${days}`, {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "โหลดสถิติการค้นหาไม่สำเร็จ");
      if (
        !Array.isArray(result.popularPlaces) ||
        !Array.isArray(result.noResults) ||
        !Number.isInteger(result.totalPlans) ||
        !Number.isInteger(result.totalSelections) ||
        !Number.isInteger(result.noResultSearches)
      ) {
        throw new Error("รูปแบบข้อมูลสถิติจากเซิร์ฟเวอร์ไม่ถูกต้อง");
      }
      if (isActive()) setAnalytics(result);
    } catch (loadError) {
      console.error("Unable to load place search analytics", loadError);
      if (isActive()) {
        setError(loadError instanceof Error ? loadError.message : "โหลดสถิติการค้นหาไม่สำเร็จ");
        setAnalytics(null);
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAnalytics(() => active);
    });
    return () => {
      active = false;
    };
  }, [loadAnalytics]);

  return (
    <main className="rc-page rc-admin-page rc-admin-users-page rc-analytics-page">
      <div className="rc-page-top">
        <Link href="/planner" className="rc-back-link">
          <ArrowLeft size={15} /> กลับแดชบอร์ดแผนที่
        </Link>
        <span className="rc-admin-role-badge">
          <ShieldCheck size={14} /> สถิติสำหรับผู้ดูแลระบบ
        </span>
      </div>

      <div className="rc-page-heading rc-analytics-heading">
        <div className="rc-eyebrow">ADMINISTRATION · TRIP PLAN INSIGHTS</div>
        <h1>สถิติแผนและการค้นหา</h1>
        <p>นับสถานที่ที่ผู้ใช้เลือกใส่ในแผนจริง และคำค้นหาที่ไม่พบผลลัพธ์ โดยไม่เก็บตัวตนหรือพิกัดเริ่มต้น</p>
      </div>

      <nav className="rc-admin-tabs" aria-label="ส่วนการจัดการระบบ">
        <Link className="rc-admin-tab-btn" href="/places-admin">
          <MapPin size={16} /> จัดการสถานที่
        </Link>
        <Link className="rc-admin-tab-btn" href="/admin/users">
          <UsersRound size={16} /> จัดการบัญชี
        </Link>
        <Link className="rc-admin-tab-btn" href="/admin/shops">
          <Store size={16} /> คำขอร้านค้า
        </Link>
        <Link className="rc-admin-tab-btn active" href="/admin/analytics" aria-current="page">
          <BarChart3 size={16} /> สถิติแผนเที่ยว
        </Link>
      </nav>

      <section className="rc-analytics-toolbar" aria-label="ตัวกรองช่วงเวลา">
        <label htmlFor="analytics-days">
          <CalendarDays size={16} /> ช่วงเวลารายงาน
        </label>
        <select
          id="analytics-days"
          value={days}
          onChange={(event) => setDays(Number(event.target.value))}
        >
          <option value={7}>7 วันล่าสุด</option>
          <option value={30}>30 วันล่าสุด</option>
        </select>
      </section>

      {error && (
        <div className="rc-form-alert" role="alert">
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rc-users-state">กำลังโหลดสถิติการค้นหา...</div>
      ) : analytics ? (
        <>
          <section className="rc-analytics-summary" aria-label="สรุปแผนการเดินทาง">
            <article className="rc-panel rc-analytics-metric">
              <span className="rc-analytics-metric-icon"><CalendarDays size={19} /></span>
              <div>
                <strong>{analytics.totalPlans.toLocaleString("th-TH")}</strong>
                <span>แผนที่สร้าง</span>
              </div>
            </article>
            <article className="rc-panel rc-analytics-metric">
              <span className="rc-analytics-metric-icon"><MapPin size={19} /></span>
              <div>
                <strong>{analytics.totalSelections.toLocaleString("th-TH")}</strong>
                <span>จุดหมายที่ใส่ในแผน</span>
              </div>
            </article>
            <article className="rc-panel rc-analytics-metric rc-analytics-metric-empty">
              <span className="rc-analytics-metric-icon"><SearchX size={19} /></span>
              <div>
                <strong>{analytics.noResultSearches.toLocaleString("th-TH")}</strong>
                <span>ครั้งที่ไม่พบผลลัพธ์</span>
              </div>
            </article>
          </section>

          <section className="rc-analytics-tables">
            <article className="rc-panel rc-analytics-card">
              <div className="rc-analytics-card-heading">
                <span><BarChart3 size={18} /></span>
                <div>
                  <h2>สถานที่ที่ถูกใส่ในแผนบ่อย</h2>
                  <p>นับจากจุดหมายที่ผู้ใช้เลือกตอนสร้างแผน</p>
                </div>
              </div>
              {analytics.popularPlaces.length === 0 ? (
                <p className="rc-users-state">ยังไม่มีการสร้างแผนในช่วงเวลานี้</p>
              ) : (
                <ol className="rc-analytics-list">
                  {analytics.popularPlaces.map((item, index) => (
                    <li key={item.id}>
                      <span className="rc-analytics-rank">{index + 1}</span>
                      <strong>{item.name} · {item.category}</strong>
                      <span className="rc-analytics-count">
                        {item.selectionCount.toLocaleString("th-TH")} ครั้ง · {item.planCount.toLocaleString("th-TH")} แผน
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </article>

            <article className="rc-panel rc-analytics-card">
              <div className="rc-analytics-card-heading">
                <span className="rc-analytics-empty-icon"><SearchX size={18} /></span>
                <div>
                  <h2>ค้นหาแล้วไม่พบผลลัพธ์</h2>
                  <p>คำค้นหาที่อาจบอกได้ว่าควรเพิ่มสถานที่หรือปรับข้อมูล</p>
                </div>
              </div>
              {analytics.noResults.length === 0 ? (
                <p className="rc-users-state">ยังไม่มีคำค้นหาที่ไม่พบผลลัพธ์</p>
              ) : (
                <ol className="rc-analytics-list rc-analytics-list-empty">
                  {analytics.noResults.map((item, index) => (
                    <li key={item.query}>
                      <span className="rc-analytics-rank">{index + 1}</span>
                      <strong>{item.query}</strong>
                      <span className="rc-analytics-count">
                        {item.noResultCount.toLocaleString("th-TH")} ครั้ง
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          </section>
        </>
      ) : null}
    </main>
  );
}
