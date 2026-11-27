"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Store,
  UsersRound,
  XCircle,
  BarChart3,
} from "lucide-react";

export default function AdminShopReviews() {
  const [applications, setApplications] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadApplications = useCallback(async () => {
    const response = await fetch("/api/admin/shops", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "โหลดคำขอร้านค้าไม่สำเร็จ");
    if (!Array.isArray(result.applications)) throw new Error("รูปแบบคำขอร้านค้าไม่ถูกต้อง");
    setApplications(result.applications);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return undefined;
      return loadApplications()
        .catch((loadError) => {
          console.error("Unable to load shop applications", loadError);
          if (active) setError(loadError.message || "โหลดคำขอร้านค้าไม่สำเร็จ");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => { active = false; };
  }, [loadApplications]);

  async function review(applicationId, decision) {
    setPendingId(applicationId);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/shops", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId,
          decision,
          rejectionReason: rejectionReasons[applicationId] || "",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "บันทึกผลการพิจารณาไม่สำเร็จ");
      setNotice(result.message || "บันทึกผลการพิจารณาแล้ว");
      await loadApplications();
    } catch (reviewError) {
      console.error("Unable to review shop application", reviewError);
      setError(reviewError.message || "บันทึกผลการพิจารณาไม่สำเร็จ");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <main className="rc-page rc-admin-page rc-shop-review-page">
      <div className="rc-page-top">
        <Link href="/planner" className="rc-back-link"><ArrowLeft size={15} /> กลับแดชบอร์ดแผนที่</Link>
        <span className="rc-admin-role-badge"><ShieldCheck size={14} /> ตรวจสอบร้านค้าก่อนเผยแพร่</span>
      </div>

      <div className="rc-page-heading">
        <div className="rc-eyebrow">SHOP MODERATION</div>
        <h1>คำขอร้านค้า</h1>
        <p>อนุมัติแล้วจึงเปลี่ยน role เป็น Shop และเผยแพร่ข้อมูลบนแผนที่</p>
      </div>

      {error && <div className="rc-form-alert" role="alert"><AlertCircle size={16} /> {error}</div>}
      {notice && <div className="rc-success-alert" role="status"><CheckCircle2 size={16} /> {notice}</div>}

      <nav className="rc-admin-tabs" aria-label="ส่วนการจัดการระบบ">
        <Link className="rc-admin-tab-btn" href="/places-admin"><MapPin size={16} /> จัดการสถานที่</Link>
        <Link className="rc-admin-tab-btn" href="/admin/users"><UsersRound size={16} /> จัดการบัญชี</Link>
        <Link className="rc-admin-tab-btn active" href="/admin/shops" aria-current="page"><Store size={16} /> คำขอร้านค้า</Link>
        <Link className="rc-admin-tab-btn" href="/admin/analytics"><BarChart3 size={16} /> สถิติแผนเที่ยว</Link>
      </nav>

      <section className="rc-shop-review-list" aria-label="รายการคำขอร้านค้า">
        {loading ? (
          <div className="rc-users-state">กำลังโหลดคำขอร้านค้า...</div>
        ) : applications.length === 0 ? (
          <div className="rc-users-state"><Store size={22} /> ไม่มีคำขอที่รอพิจารณา</div>
        ) : applications.map((application) => (
          <article className="rc-panel rc-shop-review-card" key={application.id}>
            <div className="rc-shop-review-heading">
              <div>
                <div className="rc-eyebrow">คำขอ #{application.id}</div>
                <h2>{application.name}</h2>
                <p>{application.ownerName} · {application.ownerEmail}</p>
              </div>
              <time>{new Date(application.submittedAt).toLocaleDateString("th-TH")}</time>
            </div>

            {application.description && <p className="rc-shop-review-description">{application.description}</p>}
            <div className="rc-shop-review-details">
              {application.address && <span><MapPin size={14} /> {application.address}</span>}
              {application.phone && <span>โทร. {application.phone}</span>}
              {application.openingHours && <span>{application.openingHours}</span>}
              {application.website && (
                <a href={application.website} target="_blank" rel="noreferrer">เว็บไซต์/โซเชียล</a>
              )}
              <a
                href={`https://www.openstreetmap.org/?mlat=${application.latitude}&mlon=${application.longitude}#map=16/${application.latitude}/${application.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                พิกัด {Number(application.latitude).toFixed(5)}, {Number(application.longitude).toFixed(5)}
              </a>
            </div>

            {application.images.length > 0 && (
              <div className="rc-shop-review-images">
                {application.images.map((image) => (
                  <Image
                    key={image.id}
                    src={image.url}
                    alt={`รูปร้าน ${application.name}`}
                    width={224}
                    height={176}
                    unoptimized
                  />
                ))}
              </div>
            )}

            <label className="rc-field rc-shop-rejection-field">
              <span className="rc-field-label">ข้อเสนอแนะเมื่อปฏิเสธ (ไม่บังคับ)</span>
              <textarea
                value={rejectionReasons[application.id] || ""}
                onChange={(event) => setRejectionReasons((current) => ({
                  ...current,
                  [application.id]: event.target.value,
                }))}
                maxLength={1000}
                rows={2}
              />
            </label>

            <div className="rc-shop-review-actions">
              <button
                className="rc-shop-reject-button"
                type="button"
                onClick={() => review(application.id, "reject")}
                disabled={pendingId === application.id}
              >
                <XCircle size={16} /> ปฏิเสธ
              </button>
              <button
                className="rc-shop-approve-button"
                type="button"
                onClick={() => review(application.id, "approve")}
                disabled={pendingId === application.id}
              >
                <CheckCircle2 size={16} /> {pendingId === application.id ? "กำลังบันทึก..." : "อนุมัติร้าน"}
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
