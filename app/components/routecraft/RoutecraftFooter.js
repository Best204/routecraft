import Link from "next/link";
import { Compass, MapPin, Route, ShieldCheck, Heart } from "lucide-react";

export default function RoutecraftFooter() {
  return (
    <footer className="rc-footer">
      <div className="rc-footer-top">
        <div className="rc-footer-col">
          <Link className="rc-brand" href="/">
            <span className="rc-brand-mark">
              <Compass size={20} />
            </span>
            <span>
              routecraft<span className="rc-brand-period">.</span>
            </span>
          </Link>
          <p className="rc-footer-tagline">
            Smart Multi-Destination Travel Planning Website
            <br />
            วางแผนการเดินทางท่องเที่ยวหลายจุดหมาย จัดเส้นทาง คำนวณเวลา และแสดงผลบนแผนที่ Leaflet แบบเรียลไทม์
          </p>
        </div>

        <div className="rc-footer-col">
          <h4>เมนูเว็บไซต์</h4>
          <div className="rc-footer-links">
            <Link href="/">หน้าแรก</Link>
            <Link href="/create-trip">สร้างแผนทริปใหม่</Link>
            <Link href="/planner">แดชบอร์ดแผนที่</Link>
            <Link href="/about">เกี่ยวกับเราและอัลกอริทึม</Link>
          </div>
        </div>

        <div className="rc-footer-col">
          <h4>เทคโนโลยี & ข้อมูล</h4>
          <div className="rc-footer-links">
            <span><MapPin size={13} className="rc-inline-icon" /> Leaflet & OpenStreetMap</span>
            <span><Route size={13} className="rc-inline-icon" /> OSRM Routing Engine</span>
            <span><ShieldCheck size={13} className="rc-inline-icon" /> Simulated RBAC System</span>
            <span>พิกัดจริงกรุงเทพมหานคร</span>
          </div>
        </div>
      </div>

      <div className="rc-footer-bottom">
        <span>© 2026 RouteCraft. All rights reserved. ออกแบบสำหรับหน้าจอ Desktop 1440px และรองรับ Responsive</span>
        <span className="rc-footer-credit">
          Made with <Heart size={13} className="rc-heart-icon" /> for Travel Planning Enthusiasts
        </span>
      </div>
    </footer>
  );
}
