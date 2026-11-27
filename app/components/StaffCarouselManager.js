"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

const emptyForm = {
  location: "",
  title: "",
  description: "",
  buttonLabel: "วางแผนเที่ยว",
};

export default function StaffCarouselManager() {
  const [slides, setSlides] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [currentImage, setCurrentImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSlides = useCallback(async () => {
    const response = await fetch("/api/staff/carousel/manage", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "โหลด Carousel ไม่สำเร็จ");
    if (!Array.isArray(result.slides)) throw new Error("รูปแบบรายการ Carousel ไม่ถูกต้อง");
    setSlides(result.slides);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return undefined;
      return loadSlides()
        .catch((loadError) => {
          console.error("Unable to load Staff Carousel manager", loadError);
          if (active) setError(loadError.message || "โหลด Carousel ไม่สำเร็จ");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => { active = false; };
  }, [loadSlides]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId("");
    setCurrentImage(null);
    setImageFile(null);
    setFormOpen(false);
  }

  function startNewSlide() {
    setForm(emptyForm);
    setEditingId("");
    setCurrentImage(null);
    setImageFile(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEditing(slide) {
    setForm({
      location: slide.location || "",
      title: slide.title,
      description: slide.description || "",
      buttonLabel: slide.buttonLabel || "วางแผนเที่ยว",
    });
    setEditingId(String(slide.id));
    setCurrentImage(slide.imageUrl ? { url: slide.imageUrl } : null);
    setImageFile(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function chooseImage(event) {
    const file = event.target.files?.[0] || null;
    if (file && file.size > 5 * 1024 * 1024) {
      event.target.value = "";
      setImageFile(null);
      setError("รูปพื้นหลังต้องมีขนาดไม่เกิน 5 MB");
      return;
    }
    setImageFile(file);
    setError("");
  }

  async function saveSlide(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      formData.append("location", form.location);
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("buttonLabel", form.buttonLabel);
      if (editingId) formData.append("id", editingId);
      if (imageFile) formData.append("image", imageFile);

      const response = await fetch("/api/staff/carousel/manage", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "บันทึกสไลด์ไม่สำเร็จ");
      setNotice(result.message || "บันทึกสไลด์แล้ว");
      await loadSlides();
      resetForm();
    } catch (saveError) {
      console.error("Unable to save Staff Carousel slide", saveError);
      setError(saveError.message || "บันทึกสไลด์ไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSlide(slide) {
    if (!window.confirm(`ลบสไลด์ "${slide.title}" ออกจาก Carousel หรือไม่?`)) return;
    setDeletingId(slide.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/staff/carousel/manage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: slide.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "ลบสไลด์ไม่สำเร็จ");
      setNotice(result.message || "ลบสไลด์แล้ว");
      await loadSlides();
      if (editingId === String(slide.id)) resetForm();
    } catch (deleteError) {
      console.error("Unable to delete Staff Carousel slide", deleteError);
      setError(deleteError.message || "ลบสไลด์ไม่สำเร็จ");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rc-panel rc-staff-manager" aria-labelledby="rc-staff-manager-title">
      <div className="rc-panel-heading">
        <div>
          <div className="rc-eyebrow">DESTINATION CAROUSEL</div>
          <h2 id="rc-staff-manager-title">จัดการภาพและข้อความหน้าแรก</h2>
          <p>การบันทึกจะแสดงบนหน้าแรกทันที สามารถเพิ่ม แก้ไข หรือลบสไลด์ได้</p>
        </div>
        <button
          type="button"
          className="rc-button rc-button-primary"
          onClick={startNewSlide}
          disabled={loading}
        >
          <Plus size={16} /> เพิ่มสไลด์
        </button>
      </div>

      {error && <div className="rc-form-alert" role="alert"><AlertCircle size={16} /> {error}</div>}
      {notice && <div className="rc-success-alert" role="status"><CheckCircle2 size={16} /> {notice}</div>}

      {formOpen && (
        <form className="rc-staff-manager-form" onSubmit={saveSlide}>
          <h3>{editingId ? "แก้ไขสไลด์" : "เพิ่มสไลด์ใหม่"}</h3>
          <div className="rc-form-row">
            <label className="rc-field">
              <span className="rc-field-label">ชื่อสถานที่ / ป้ายกำกับ</span>
              <input
                name="location"
                value={form.location}
                onChange={updateForm}
                maxLength={120}
                placeholder="เช่น เชียงใหม่ · ภาคเหนือ"
              />
            </label>
            <label className="rc-field">
              <span className="rc-field-label">ข้อความบนปุ่ม *</span>
              <input
                name="buttonLabel"
                value={form.buttonLabel}
                onChange={updateForm}
                maxLength={60}
                required
              />
            </label>
          </div>
          <label className="rc-field">
            <span className="rc-field-label">หัวข้อ *</span>
            <input
              name="title"
              value={form.title}
              onChange={updateForm}
              maxLength={180}
              required
            />
          </label>
          <label className="rc-field">
            <span className="rc-field-label">ข้อความอธิบาย</span>
            <textarea
              name="description"
              value={form.description}
              onChange={updateForm}
              maxLength={1000}
              rows={3}
            />
          </label>
          <label className="rc-field">
            <span className="rc-field-label"><FileImage size={15} /> ภาพพื้นหลัง *</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={chooseImage}
              required={!currentImage && !imageFile}
            />
            <small className="rc-staff-manager-note">JPEG, PNG หรือ WebP ขนาดไม่เกิน 5 MB</small>
            {currentImage && !imageFile && (
              <span className="rc-staff-manager-preview">
                <Image src={currentImage.url} alt="ภาพพื้นหลังปัจจุบัน" width={240} height={120} unoptimized />
                <small>ใช้รูปเดิม หรือเลือกรูปใหม่แทน</small>
              </span>
            )}
            {imageFile && <small className="rc-staff-manager-note">{imageFile.name}</small>}
          </label>
          <div className="rc-staff-manager-form-actions">
            <button type="button" className="rc-button rc-button-outline" onClick={resetForm} disabled={saving}>
              <X size={15} /> ยกเลิก
            </button>
            <button type="submit" className="rc-button rc-button-primary" disabled={saving}>
              <Save size={15} /> {saving ? "กำลังบันทึก..." : "บันทึกสไลด์"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="rc-loading-state">กำลังโหลดสไลด์...</p>
      ) : slides.length === 0 ? (
        <p className="rc-empty-state">ยังไม่มีสไลด์ กด “เพิ่มสไลด์” เพื่อสร้าง Carousel</p>
      ) : (
        <div className="rc-staff-manager-list">
          {slides.map((slide, index) => (
            <article className="rc-staff-manager-item" key={slide.id}>
              <Image src={slide.imageUrl} alt={slide.title} width={220} height={124} unoptimized />
              <div className="rc-staff-manager-item-copy">
                <small>สไลด์ {String(index + 1).padStart(2, "0")} · {slide.location || "สถานที่แนะนำ"}</small>
                <strong>{slide.title}</strong>
                {slide.description && <p>{slide.description}</p>}
              </div>
              <div className="rc-staff-manager-item-actions">
                <button
                  type="button"
                  className="rc-shop-details-button"
                  onClick={() => startEditing(slide)}
                  disabled={deletingId === slide.id}
                >
                  <Pencil size={14} /> แก้ไข
                </button>
                <button
                  type="button"
                  className="rc-shop-reject-button"
                  onClick={() => void deleteSlide(slide)}
                  disabled={deletingId === slide.id}
                >
                  <Trash2 size={14} /> {deletingId === slide.id ? "กำลังลบ..." : "ลบ"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
