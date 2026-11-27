"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export default function DestinationCarousel() {
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSlides() {
      try {
        const response = await fetch("/api/staff/carousel", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "โหลด Carousel ไม่สำเร็จ");
        if (!Array.isArray(result.slides)) throw new Error("รูปแบบข้อมูล Carousel ไม่ถูกต้อง");
        if (active) setSlides(result.slides);
      } catch (loadError) {
        console.error("Unable to load destination Carousel", loadError);
        if (active) setError(loadError.message || "โหลด Carousel ไม่สำเร็จ");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSlides();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (loading) {
    return <div className="rc-destination-carousel-loading" role="status">กำลังโหลดสถานที่ท่องเที่ยว...</div>;
  }
  if (error) {
    return <div className="rc-destination-carousel-error" role="alert">{error}</div>;
  }
  if (!slides.length) return null;

  const destination = slides[activeIndex];
  const selectDestination = (index) => {
    setActiveIndex((index + slides.length) % slides.length);
  };

  return (
    <section
      className="rc-destination-carousel"
      aria-label="สถานที่ท่องเที่ยวแนะนำ"
      aria-roledescription="carousel"
    >
      <div className="rc-destination-carousel-image" key={destination.id}>
        <Image
          src={destination.imageUrl}
          alt={`${destination.location ? `${destination.location}: ` : ""}${destination.title}`}
          fill
          sizes="100vw"
          preload={activeIndex === 0}
        />
      </div>
      <div className="rc-destination-carousel-shade" />

      <div className="rc-destination-carousel-content" aria-live={paused ? "polite" : "off"}>
        {destination.location && <span className="rc-destination-location">{destination.location}</span>}
        <h2>{destination.title}</h2>
        <p>{destination.description}</p>
        <Link className="rc-destination-cta" href="/create-trip">
          {destination.buttonLabel || "วางแผนเที่ยว"} <ArrowRight size={17} />
        </Link>
      </div>

      <div className="rc-destination-carousel-controls">
        <div className="rc-destination-pagination" aria-label="เลือกสถานที่ท่องเที่ยว">
          {slides.map((item, index) => (
            <button
              type="button"
              key={item.id}
              aria-label={`แสดงสไลด์ ${index + 1}: ${item.location || item.title}`}
              aria-current={activeIndex === index ? "true" : undefined}
              onClick={() => selectDestination(index)}
            >
              {String(index + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
        <div className="rc-destination-playback">
          <button
            type="button"
            aria-label={paused ? "เล่น Carousel อัตโนมัติ" : "หยุด Carousel ชั่วคราว"}
            onClick={() => setPaused((current) => !current)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button
            type="button"
            aria-label="สถานที่ถัดไป"
            onClick={() => selectDestination(activeIndex + 1)}
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            aria-label="สถานที่ก่อนหน้า"
            onClick={() => selectDestination(activeIndex - 1)}
          >
            <ChevronLeft size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
