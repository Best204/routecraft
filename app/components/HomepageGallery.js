"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function HomepageGallery() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadImages() {
      try {
        const response = await fetch("/api/homepage-gallery", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "โหลดรูปภาพไม่สำเร็จ");
        if (!Array.isArray(result.images)) throw new Error("รูปแบบรายการรูปภาพไม่ถูกต้อง");
        if (active) {
          setImages(result.images);
          setError("");
        }
      } catch (loadError) {
        console.error("Unable to load homepage gallery", loadError);
        if (active) setError(loadError.message || "โหลดรูปภาพไม่สำเร็จ");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadImages();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <section className="rc-home-gallery rc-home-gallery-loading" aria-label="ภาพแนะนำ">
        <p role="status">กำลังโหลดภาพแนะนำ...</p>
      </section>
    );
  }
  if (error) {
    return (
      <section className="rc-home-gallery rc-home-gallery-error" role="alert">
        ไม่สามารถโหลดภาพแนะนำได้: {error}
      </section>
    );
  }
  if (!images.length) return null;

  return (
    <section className="rc-home-gallery" aria-labelledby="rc-home-gallery-title">
      <div className="rc-home-gallery-heading">
        <div>
          <div className="rc-eyebrow">INSPIRATION GALLERY</div>
          <h2 id="rc-home-gallery-title">ไอเดียเที่ยวที่อยากแบ่งปัน</h2>
        </div>
        <p>ภาพแนะนำและอินโฟกราฟิกที่คัดสรรโดยทีมงาน RouteCraft</p>
      </div>
      <div className={`rc-home-gallery-grid${images.length === 1 ? " rc-home-gallery-grid-single" : ""}`}>
        {images.map((image) => (
          <figure className="rc-home-gallery-item" key={image.id}>
            <div className="rc-home-gallery-frame">
              <Image
                src={image.imageUrl}
                alt={image.altText}
                fill
                sizes="(max-width: 760px) 100vw, 1100px"
                unoptimized
              />
            </div>
            <figcaption>{image.altText}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
