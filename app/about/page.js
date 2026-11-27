export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Clock3,
  MapPinned,
  Route,
  Cpu,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import RoutecraftHeader from "../components/routecraft/RoutecraftHeader";
import RoutecraftFooter from "../components/routecraft/RoutecraftFooter";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const metadata = {
  title: "เกี่ยวกับ RouteCraft · Travel Route Planning Website",
  description: "ทำความรู้จัก RouteCraft วัตถุประสงค์ ปัญหาที่ต้องการแก้ไข และหลักการทำงานของระบบ",
};

export default async function AboutPage() {
  await requireRoutecraftUser();

  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <main className="rc-page rc-about-page">
        {/* Hero Section */}
        <div className="rc-about-hero">
          <div className="rc-eyebrow">
            <Compass size={14} className="rc-inline-icon" /> ABOUT ROUTECRAFT
          </div>
          <h1>
            วางแผนการเดินทางอย่างชาญฉลาด
            <br />
            <span>ใช้เวลากับการท่องเที่ยวให้คุ้มค่าที่สุด</span>
          </h1>
          <p className="rc-about-lead">
            RouteCraft คือเว็บแอปพลิเคชันสำหรับวางแผนการเดินทางท่องเที่ยวหลายจุดหมาย (Multi-Destination Itinerary Planner)
            ที่ช่วยให้นักเดินทางจัดลำดับสถานที่ คำนวณเวลาการเดินทางและเวลาเที่ยวชม พร้อมแสดงเส้นทางบนแผนที่ Leaflet ในหน้าเดียว
          </p>
        </div>

        {/* 4 Core Pillars */}
        <section className="rc-about-grid">
          {/* 1. What is RouteCraft */}
          <article className="rc-about-card">
            <span className="rc-about-card-icon">
              <Compass size={22} />
            </span>
            <h2>1. RouteCraft คืออะไร?</h2>
            <p>
              RouteCraft เป็นแพลตฟอร์มช่วยจัดทริปท่องเที่ยวแบบวันเดียวหรือหลายจุดหมาย ออกแบบมาเพื่อให้นักเดินทางเห็นภาพรวมของทริปอย่างเป็นรูปธรรม
              ตั้งแต่จุดเริ่มต้น ลำดับสถานที่ เวลาที่ต้องใช้ในแต่ละจุด ไปจนถึงระยะทางรวมบนท้องถนน
            </p>
            <ul className="rc-about-list">
              <li><CheckCircle2 size={14} /> รองรับจุดเริ่มต้นและจุดหมายปลายทางหลายแห่ง</li>
              <li><CheckCircle2 size={14} /> แสดงเส้นทางและหมุดลำดับสถานที่บนแผนที่ OpenStreetMap</li>
              <li><CheckCircle2 size={14} /> จำลองเวลาตามไทม์ไลน์จริง (Estimated Timeline)</li>
            </ul>
          </article>

          {/* 2. The Problems to Solve */}
          <article className="rc-about-card">
            <span className="rc-about-card-icon rc-icon-warn">
              <MapPinned size={22} />
            </span>
            <h2>2. ปัญหาที่ต้องการแก้ไข</h2>
            <p>
              การวางแผนเที่ยวในเมืองใหญ่อย่างกรุงเทพมหานครมักพบปัญหาการเดินทางย้อนไปย้อนมา
              (Backtracking) ทำให้เสียเวลาและค่าเดินทางโดยใช่เหตุ นอกจากนี้ นักท่องเที่ยวมักกะเวลาแวะชมและเวลาบนถนนผิดพลาด
              จนทริปแน่นเกินไปหรือไปไม่ทันเวลาเปิด-ปิด
            </p>
            <ul className="rc-about-list">
              <li><CheckCircle2 size={14} /> เส้นทางกระโดดข้ามฝั่งแม่น้ำหรือวนไปมาอย่างไร้ทิศทาง</li>
              <li><CheckCircle2 size={14} /> เวลาที่ใช้ทั้งหมดเกินเวลาที่มี จนเที่ยวได้ไม่ครบตามแผน</li>
              <li><CheckCircle2 size={14} /> ความยุ่งยากในการเปิดหลายแอปสลับไปมาระหว่างแผนที่ บันทึก และรีวิว</li>
            </ul>
          </article>

          {/* 3. Objectives */}
          <article className="rc-about-card">
            <span className="rc-about-card-icon rc-icon-purple">
              <Route size={22} />
            </span>
            <h2>3. วัตถุประสงค์ของเว็บไซต์</h2>
            <p>
              RouteCraft พัฒนาขึ้นเพื่อเป็นเครื่องมือช่วยตัดสินใจ (Decision Support Tool)
              ที่รวมการจัดลำดับเส้นทาง การคำนวณเวลา และการแนะนำสถานที่ไว้ในแพลตฟอร์มเดียวอย่างลงตัว
            </p>
            <ul className="rc-about-list">
              <li><CheckCircle2 size={14} /> ช่วยจัดลำดับสถานที่อัตโนมัติเพื่อลดระยะทางรวม</li>
              <li><CheckCircle2 size={14} /> แยกคำนวณเวลาเดินทางและเวลาเที่ยวชมอย่างชัดเจน</li>
              <li><CheckCircle2 size={14} /> ตรวจสอบเงื่อนไขเวลาที่มี พร้อมระบบแจ้งเตือนแบบเรียลไทม์</li>
              <li><CheckCircle2 size={14} /> แนะนำร้านอาหาร คาเฟ่ และสถานที่น่าสนใจใกล้เคียงตามเส้นทาง</li>
            </ul>
          </article>

          {/* 4. How the System Works */}
          <article className="rc-about-card">
            <span className="rc-about-card-icon rc-icon-blue">
              <Cpu size={22} />
            </span>
            <h2>4. วิธีการทำงานของระบบ</h2>
            <p>
              ระบบเบื้องหลังของ RouteCraft ขับเคลื่อนด้วยสถาปัตยกรรมที่คำนึงถึงประสิทธิภาพและความยืดหยุ่น:
            </p>
            <ul className="rc-about-list">
              <li>
                <strong>Route Optimization:</strong> ใช้อัลกอริทึม <em>Nearest Neighbor</em> (Heuristic TSP) เริ่มจากจุดเริ่มต้นที่ผู้ใช้กำหนด แล้วค้นหาสถานที่ใกล้ที่สุดในลำดับถัดไป
              </li>
              <li>
                <strong>Haversine Formula:</strong> คำนวณระยะห่างทางภูมิศาสตร์บนส่วนโค้งของโลกอย่างแม่นยำจากพิกัดจริง (Latitude &amp; Longitude)
              </li>
              <li>
                <strong>Pluggable Routing API:</strong> เชื่อมต่อกับ OSRM (Open Source Routing Machine) เพื่อขอข้อมูลเส้นทางจริงบนโครงข่ายถนน พร้อมระบบ Fallback สลับไปใช้ Straight-line Estimation เมื่อออฟไลน์
              </li>
              <li>
                <strong>Database RBAC:</strong> ใช้บทบาท Member, Staff และ Admin จากฐานข้อมูลควบคุมสิทธิ์ RouteCraft
              </li>
            </ul>
          </article>
        </section>

        {/* Algorithm Heuristic Note */}
        <div className="rc-about-disclaimer-box">
          <Sparkles size={20} className="rc-sparkle-icon" />
          <div>
            <h3>ข้อจำกัดและความโปร่งใสของอัลกอริทึม (Heuristic Disclaimer)</h3>
            <p>
              เนื่องจากปัญหาการเดินทางหลายจุดหมาย (Traveling Salesperson Problem - TSP) เป็นปัญหาประเภท NP-hard
              ระบบ RouteCraft จึงเลือกใช้อัลกอริทึม Nearest Neighbor ซึ่งเป็นวิธีเชิงประมาณค่า (Greedy Heuristic)
              เพื่อให้ได้คำตอบที่รวดเร็วและสมเหตุสมผลสำหรับผู้ใช้งานทั่วไป <strong>ระบบไม่ได้รับประกันว่าเป็นเส้นทางที่สั้นที่สุดในทางคณิตศาสตร์อย่างสมบูรณ์ในทุกกรณี</strong>{" "}
              นอกจากนี้ เวลาเดินทางและระยะทางบนท้องถนนอาจคลาดเคลื่อนตามสภาพการจราจรจริง สภาพอากาศ และการปิดถนนในแต่ละช่วงเวลา
            </p>
          </div>
        </div>

        {/* Technology Stack Grid */}
        <section className="rc-about-tech">
          <div className="rc-section-heading">
            <div>
              <div className="rc-eyebrow">UNDER THE HOOD</div>
              <h2>เทคโนโลยีที่ใช้งานในโปรเจกต์</h2>
            </div>
            <p>สถาปัตยกรรมเว็บสมัยใหม่ รองรับการขยายและเชื่อมต่อ API ภายนอก</p>
          </div>

          <div className="rc-tech-grid">
            <div className="rc-tech-pill">
              <Layers size={18} />
              <div>
                <strong>React + Next.js App Router</strong>
                <small>Frontend Core &amp; Modern Component Architecture</small>
              </div>
            </div>
            <div className="rc-tech-pill">
              <MapPinned size={18} />
              <div>
                <strong>Leaflet &amp; OpenStreetMap</strong>
                <small>Interactive Tile Layers, Markers &amp; Polylines</small>
              </div>
            </div>
            <div className="rc-tech-pill">
              <Route size={18} />
              <div>
                <strong>OSRM Routing Provider</strong>
                <small>Turn-by-turn road geometries &amp; duration calculations</small>
              </div>
            </div>
            <div className="rc-tech-pill">
              <ShieldCheck size={18} />
              <div>
                <strong>MySQL/TiDB Authentication &amp; RBAC</strong>
                <small>บทบาทผู้ใช้จากฐานข้อมูลร่วมกับ session cookie</small>
              </div>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="rc-cta">
          <div>
            <div className="rc-eyebrow">READY TO PLAN?</div>
            <h2>
              เริ่มต้นจัดทริปของคุณ
              <br />
              ได้แล้ววันนี้
            </h2>
          </div>
          <Link className="rc-button rc-button-light" href="/create-trip">
            เริ่มสร้างแผนการเดินทาง <ArrowRight size={17} />
          </Link>
        </section>
      </main>
      <RoutecraftFooter />
    </div>
  );
}
