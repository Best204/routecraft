"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { hasPermission } from "@/lib/permissions";

function formatReviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? ""
    : date.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
}

export function PlaceReviewButton({ place, userRole }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState({
    average: Number(place?.reviewAverage) || 0,
    count: Number(place?.reviewCount) || 0,
  });

  if (!place || place.type === "shop") return null;

  return (
    <>
      <button
        type="button"
        className="rc-review-launch"
        onClick={() => setOpen(true)}
        aria-label={`อ่านหรือเขียนรีวิว ${place.name}`}
      >
        <Star size={14} fill={summary.count ? "currentColor" : "none"} />
        {summary.count
          ? `${summary.average.toFixed(1)} · ${summary.count} รีวิว`
          : "เขียนรีวิวแรก"}
      </button>
      {open && (
        <PlaceReviewDialog
          place={place}
          userRole={userRole}
          onClose={() => setOpen(false)}
          onSummaryChange={setSummary}
        />
      )}
    </>
  );
}

function PlaceReviewDialog({ place, userRole, onClose, onSummaryChange }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function closeOnCancel(event) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="rc-review-dialog"
      aria-labelledby="rc-review-panel-title"
      onCancel={closeOnCancel}
    >
      <PlaceReviewsPanel
        place={place}
        userRole={userRole}
        embedded
        onClose={onClose}
        onSummaryChange={onSummaryChange}
        fullPageHref={`/places/${encodeURIComponent(place.id)}/reviews`}
      />
    </dialog>
  );
}

export function PlaceReviewsPanel({
  place,
  userRole,
  embedded = false,
  onClose,
  onSummaryChange,
  fullPageHref,
}) {
  const [summary, setSummary] = useState({ average: 0, count: 0 });
  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingReviewId, setPendingReviewId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canModerate = hasPermission(userRole, "reviews:moderate");

  const loadReviews = useCallback(async () => {
    const response = await fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`, {
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "โหลดรีวิวไม่สำเร็จ");
    if (!result.summary || !Array.isArray(result.reviews)) {
      throw new Error("รูปแบบข้อมูลรีวิวไม่ถูกต้อง");
    }
    return result;
  }, [place.id]);

  const applyReviews = useCallback((result) => {
    setSummary(result.summary);
    setReviews(result.reviews);
    setMyReview(result.myReview || null);
    setRating(result.myReview?.rating || 0);
    setComment(result.myReview?.comment || "");
    onSummaryChange?.(result.summary);
  }, [onSummaryChange]);

  useEffect(() => {
    let active = true;
    loadReviews()
      .then((result) => {
        if (active) applyReviews(result);
      })
      .catch((loadError) => {
        console.error("Unable to load place reviews", loadError);
        if (active) setError(loadError.message || "โหลดรีวิวไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyReviews, loadReviews]);

  async function submitReview(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "บันทึกรีวิวไม่สำเร็จ");
      applyReviews(await loadReviews());
      setNotice(result.message || "บันทึกรีวิวแล้ว");
    } catch (saveError) {
      console.error("Unable to save place review", saveError);
      setError(saveError.message || "บันทึกรีวิวไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMyReview() {
    if (!window.confirm("ลบรีวิวของคุณใช่หรือไม่?")) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "ลบรีวิวไม่สำเร็จ");
      applyReviews(await loadReviews());
      setNotice(result.message || "ลบรีวิวแล้ว");
    } catch (deleteError) {
      console.error("Unable to delete place review", deleteError);
      setError(deleteError.message || "ลบรีวิวไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  async function updateReviewVisibility(review) {
    const nextStatus = review.status === "visible" ? "hidden" : "visible";
    setPendingReviewId(review.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/places/${encodeURIComponent(place.id)}/reviews`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: review.id, status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "แก้ไขสถานะรีวิวไม่สำเร็จ");
      applyReviews(await loadReviews());
      setNotice(result.message || "แก้ไขสถานะรีวิวแล้ว");
    } catch (moderationError) {
      console.error("Unable to moderate place review", moderationError);
      setError(moderationError.message || "แก้ไขสถานะรีวิวไม่สำเร็จ");
    } finally {
      setPendingReviewId(null);
    }
  }

  return (
    <section
      className={`rc-review-panel${embedded ? " rc-review-panel-embedded" : ""}`}
      aria-labelledby="rc-review-panel-title"
    >
      <div className="rc-review-panel-content">
        <div className="rc-review-panel-heading">
          <div>
            <div className="rc-eyebrow">PLACE REVIEWS</div>
            {embedded
              ? <h2 id="rc-review-panel-title">{place.name}</h2>
              : <h1 id="rc-review-panel-title">{place.name}</h1>}
            <p>
              <Star size={15} fill="currentColor" />
              <strong>{summary.count ? summary.average.toFixed(1) : "—"}</strong>
              <span>จาก {summary.count} รีวิว</span>
            </p>
          </div>
          {(onClose || fullPageHref) && (
            <div className="rc-review-panel-heading-actions">
              {fullPageHref && (
                <Link className="rc-review-full-page-link" href={fullPageHref}>
                  เปิดหน้ารีวิวเต็ม
                </Link>
              )}
              {onClose && (
                <button
                  type="button"
                  className="rc-icon-button"
                  aria-label="ปิดหน้าต่างรีวิว"
                  onClick={onClose}
                >
                  <X size={17} />
                </button>
              )}
            </div>
          )}
        </div>

        {error && <div className="rc-form-alert" role="alert"><AlertCircle size={16} /> {error}</div>}
        {notice && <div className="rc-success-alert" role="status"><CheckCircle2 size={16} /> {notice}</div>}

        <form className="rc-review-form" onSubmit={submitReview}>
          <div className="rc-field">
            <span className="rc-field-label">ให้คะแนน *</span>
            <div className="rc-review-rating" role="radiogroup" aria-label="คะแนนรีวิว">
              {[1, 2, 3, 4, 5].map((value) => (
                <label className={value <= rating ? "selected" : ""} key={value}>
                  <input
                    type="radio"
                    name={`place-review-${place.id}`}
                    value={value}
                    checked={rating === value}
                    onChange={() => setRating(value)}
                    required
                    aria-label={`${value} ดาว`}
                  />
                  <Star size={25} fill={value <= rating ? "currentColor" : "none"} />
                </label>
              ))}
              <span>{rating ? `${rating} / 5` : "เลือกคะแนน"}</span>
            </div>
          </div>
          <label className="rc-field">
            <span className="rc-field-label">ความคิดเห็น (ไม่บังคับ)</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="แบ่งปันประสบการณ์ของคุณ"
            />
          </label>
          {myReview?.status === "hidden" && (
            <p className="rc-review-hidden-note" role="status">
              รีวิวของคุณถูกซ่อนโดยผู้ดูแล การแก้ไขจะยังไม่ทำให้รีวิวกลับมาแสดง
            </p>
          )}
          <div className="rc-review-form-actions">
            {myReview && (
              <button
                type="button"
                className="rc-shop-reject-button"
                onClick={() => void deleteMyReview()}
                disabled={saving}
              >
                <Trash2 size={14} /> ลบรีวิวของฉัน
              </button>
            )}
            <button type="submit" className="rc-button rc-button-primary" disabled={saving || !rating}>
              {saving ? "กำลังบันทึก..." : myReview ? "บันทึกการแก้ไข" : "ส่งรีวิว"}
            </button>
          </div>
        </form>

        <section className="rc-review-list" aria-label="รีวิวทั้งหมด">
          <h3>รีวิวจากผู้ใช้</h3>
          {loading ? (
            <p className="rc-loading-state">กำลังโหลดรีวิว...</p>
          ) : reviews.length === 0 ? (
            <p className="rc-empty-state">ยังไม่มีรีวิว เป็นคนแรกที่แบ่งปันประสบการณ์ได้เลย</p>
          ) : (
            reviews.map((review) => (
              <article
                className={`rc-review-item${review.status === "hidden" ? " rc-review-item-hidden" : ""}`}
                key={review.id}
              >
                <div className="rc-review-item-heading">
                  <div>
                    <strong>{review.userName}</strong>
                    <time>{formatReviewDate(review.createdAt)}</time>
                  </div>
                  <span className="rc-review-item-rating" aria-label={`${review.rating} จาก 5 ดาว`}>
                    <Star size={14} fill="currentColor" /> {review.rating}.0
                  </span>
                </div>
                {review.status === "hidden" && <span className="rc-review-status">ซ่อนอยู่</span>}
                {review.comment && <p>{review.comment}</p>}
                {canModerate && (
                  <button
                    type="button"
                    className="rc-review-moderate"
                    onClick={() => void updateReviewVisibility(review)}
                    disabled={pendingReviewId === review.id}
                  >
                    {review.status === "visible" ? <EyeOff size={14} /> : <Eye size={14} />}
                    {pendingReviewId === review.id
                      ? "กำลังบันทึก..."
                      : review.status === "visible" ? "ซ่อนรีวิว" : "แสดงรีวิว"}
                  </button>
                )}
              </article>
            ))
          )}
        </section>
      </div>
    </section>
  );
}
