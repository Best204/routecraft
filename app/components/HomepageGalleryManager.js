"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AlertCircle, CheckCircle2, FileImage, Trash2, Upload } from "lucide-react";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function HomepageGalleryManager() {
  const [images, setImages] = useState([]);
  const [altText, setAltText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fileInputRef = useRef(null);

  const loadImages = useCallback(async () => {
    const response = await fetch("/api/staff/homepage-gallery", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "โหลดรูปภาพไม่สำเร็จ");
    if (!Array.isArray(result.images)) throw new Error("รูปแบบรายการรูปภาพไม่ถูกต้อง");
    setImages(result.images);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return undefined;
      return loadImages()
        .catch((loadError) => {
          console.error("Unable to load homepage gallery manager", loadError);
          if (active) setError(loadError.message || "โหลดรูปภาพไม่สำเร็จ");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, [loadImages]);

  function chooseImage(event) {
    const file = event.target.files?.[0] || null;
    if (file && file.size > MAX_IMAGE_SIZE) {
      event.target.value = "";
      setImageFile(null);
      setError("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
      return;
    }
    setImageFile(file);
    setError("");
  }

  async function uploadImage(event) {
    event.preventDefault();
    setUploading(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("altText", altText);
      formData.append("image", imageFile);
      const response = await fetch("/api/staff/homepage-gallery", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "อัปโหลดรูปภาพไม่สำเร็จ");

      setNotice(result.message || "เพิ่มรูปภาพแล้ว");
      await loadImages();
      setAltText("");
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (uploadError) {
      console.error("Unable to upload homepage gallery image", uploadError);
      setError(uploadError.message || "อัปโหลดรูปภาพไม่สำเร็จ");
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(image) {
    if (!window.confirm("ลบรูปนี้ออกจากหน้าหลักหรือไม่?")) return;
    setDeletingId(image.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/staff/homepage-gallery", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: image.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "ลบรูปภาพไม่สำเร็จ");
      setNotice(result.message || "ลบรูปภาพแล้ว");
      await loadImages();
    } catch (deleteError) {
      console.error("Unable to delete homepage gallery image", deleteError);
      setError(deleteError.message || "ลบรูปภาพไม่สำเร็จ");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rc-panel rc-home-gallery-manager" aria-labelledby="rc-home-gallery-manager-title">
      <div className="rc-panel-heading">
        <div>
          <div className="rc-eyebrow">HOMEPAGE INFOGRAPHICS</div>
          <h2 id="rc-home-gallery-manager-title">จัดการภาพอินโฟกราฟิกหน้าหลัก</h2>
          <p>รูปจะแสดงเต็มภาพโดยไม่ถูกครอป รองรับ JPEG, PNG และ WebP ขนาดไม่เกิน 5 MB</p>
        </div>
      </div>

      {error && <div className="rc-form-alert" role="alert"><AlertCircle size={16} /> {error}</div>}
      {notice && <div className="rc-success-alert" role="status"><CheckCircle2 size={16} /> {notice}</div>}

      <form className="rc-home-gallery-form" onSubmit={uploadImage}>
        <label className="rc-field">
          <span className="rc-field-label">ข้อความอธิบายภาพ *</span>
          <input
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            maxLength={240}
            placeholder="เช่น แนะนำสถานที่ท่องเที่ยวยอดนิยมในกรุงเทพฯ"
            required
          />
        </label>
        <label className="rc-field">
          <span className="rc-field-label"><FileImage size={15} /> เลือกภาพ *</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={chooseImage}
            required
          />
        </label>
        <div className="rc-home-gallery-form-actions">
          <button type="submit" className="rc-button rc-button-primary" disabled={uploading || !imageFile}>
            <Upload size={15} /> {uploading ? "กำลังอัปโหลด..." : "อัปโหลดและแสดงบนหน้าหลัก"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="rc-loading-state">กำลังโหลดรูปภาพ...</p>
      ) : images.length === 0 ? (
        <p className="rc-empty-state">ยังไม่มีภาพอินโฟกราฟิก</p>
      ) : (
        <div className="rc-home-gallery-manager-list">
          {images.map((image) => (
            <article className="rc-home-gallery-manager-item" key={image.id}>
              <Image src={image.imageUrl} alt={image.altText} width={240} height={160} unoptimized />
              <p>{image.altText}</p>
              <button
                type="button"
                className="rc-shop-reject-button"
                onClick={() => void deleteImage(image)}
                disabled={deletingId === image.id}
              >
                <Trash2 size={14} /> {deletingId === image.id ? "กำลังลบ..." : "ลบรูป"}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
