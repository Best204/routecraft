export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  Clock3,
  Compass,
  Map,
  MapPinned,
  Route,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Coffee,
  Utensils,
  CarFront,
} from "lucide-react";
import RoutecraftHeader from "./components/routecraft/RoutecraftHeader";
import RoutecraftFooter from "./components/routecraft/RoutecraftFooter";
import DestinationCarousel from "./components/DestinationCarousel";
import HomepageGallery from "./components/HomepageGallery";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export default async function Home() {
  await requireRoutecraftUser();

  return (
    <main className="rc-site rc-site-home">
      <RoutecraftHeader />
      <DestinationCarousel />
      <HomepageGallery />

      {/* Hero Section */}
      <section className="rc-hero">
        <div className="rc-hero-copy">
          <div className="rc-eyebrow">
            <span className="rc-eyebrow-dot" /> SMART TRAVEL ROUTE PLANNING
          </div>
          <h1>
            วางแผนทริปหลายจุดหมาย
            <br />
            จัดเส้นทางให้ <span>ลงตัวในวันเดียว</span>
          </h1>
          <p>
            RouteCraft ช่วยจัดลำดับสถานที่ท่องเที่ยว คำนวณเวลาเดินทางและเวลาเที่ยวชม
            พร้อมแสดงเส้นทางบนแผนที่ Leaflet และเตือนเมื่อเวลาเกินกำหนด
          </p>
          <div className="rc-hero-actions">
            <Link className="rc-button rc-button-primary rc-hero-cta" href="/create-trip">
              เริ่มวางแผนทริป <ArrowRight size={17} />
            </Link>
            <Link className="rc-button rc-button-outline" href="/planner">
              <Map size={16} /> แดชบอร์ดแผนที่
            </Link>
            <Link className="rc-text-link" href="/about">
              เกี่ยวกับระบบ <ArrowDownRight size={15} />
            </Link>
          </div>
          <div className="rc-social-proof">
            <div className="rc-avatar-stack">
              <i>กท</i>
              <i>สย</i>
              <i>อร</i>
            </div>
            <span>
              <strong>พิกัดจริงในกรุงเทพฯ</strong> · วัดพระแก้ว, สยามพารากอน, ไอคอนสยาม และอีกมากมาย
            </span>
          </div>
        </div>

        {/* Hero Interactive Art Card */}
        <div className="rc-hero-art" aria-label="ภาพประกอบแผนที่เส้นทางท่องเที่ยว">
          <div className="rc-art-label">
            <MapPinned size={15} /> BANGKOK, THAILAND
          </div>
          <div className="rc-art-grid" />
          <svg className="rc-art-route" viewBox="0 0 550 490" role="presentation">
            <path d="M92 342 C150 320 147 260 219 263 S286 325 325 247 S371 182 440 165" />
            <path
              className="rc-art-route-dash"
              d="M92 342 C150 320 147 260 219 263 S286 325 325 247 S371 182 440 165"
            />
          </svg>
          <div className="rc-art-pin rc-pin-one">
            <span>S</span>
          </div>
          <div className="rc-art-pin rc-pin-two">
            <span>01</span>
          </div>
          <div className="rc-art-pin rc-pin-three">
            <span>02</span>
          </div>
          <div className="rc-art-pin rc-pin-four">
            <span>03</span>
          </div>
          <div className="rc-map-note rc-note-start">
            <span className="rc-note-dot" /> จุดเริ่มต้น: สยามพารากอน <small>09:00</small>
          </div>
          <div className="rc-map-note rc-note-end">
            <Sparkles size={14} /> ปลายทาง: วัดอรุณฯ
          </div>
          <div className="rc-art-distance">
            <Route size={15} />
            <span>
              <b>คำนวณเส้นทางอัตโนมัติ</b>
              <small>ลดระยะทางและเวลาเดินทางรวม</small>
            </span>
          </div>
          <div className="rc-art-compass">
            N<span>↑</span>
          </div>
          <div className="rc-art-caption">
            Leaflet + OSRM Routing Engine
          </div>
        </div>

        <div className="rc-hero-bottom">
          <span>
            <CheckCircle2 size={15} className="rc-inline-icon" /> Nearest Neighbor Optimization
          </span>
          <span>
            <CheckCircle2 size={15} className="rc-inline-icon" /> Haversine Distance Calculation
          </span>
          <span>
            <CheckCircle2 size={15} className="rc-inline-icon" /> Leaflet &amp; OpenStreetMap
          </span>
          <span>
            <CheckCircle2 size={15} className="rc-inline-icon" /> สิทธิ์จากบัญชีฐานข้อมูล (Member/Staff/Shop/Admin)
          </span>
        </div>
      </section>

      {/* Feature Section */}
      <section className="rc-section rc-features" id="features">
        <div className="rc-section-heading">
          <div>
            <div className="rc-eyebrow">CORE CAPABILITIES</div>
            <h2>
              ทุกฟีเจอร์ที่จำเป็น
              <br />
              สำหรับแผนการเดินทางที่สมบูรณ์แบบ
            </h2>
          </div>
          <p>
            ตั้งแต่การเลือกสถานที่ จัดลำดับเส้นทาง คำนวณเวลา และตรวจเช็กงบเวลา
            ทุกอย่างผสานอยู่ในแดชบอร์ด 3 คอลัมน์ที่ใช้งานง่าย
          </p>
        </div>

        <div className="rc-feature-grid">
          {/* Feature 1 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon">
              <Route size={20} />
            </span>
            <h3>จัดลำดับเส้นทางอัตโนมัติ</h3>
            <p>
              ใช้อัลกอริทึม Nearest Neighbor จัดเรียงสถานที่จากจุดเริ่มต้นเพื่อลดระยะทางรวม
              พร้อมอิสระในการสลับตำแหน่งหรือปรับเปลี่ยนเองได้ตลอดเวลา
            </p>
            <span className="rc-feature-number">01 / ROUTE OPTIMIZATION</span>
          </article>

          {/* Feature 2 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon rc-icon-sand">
              <Map size={20} />
            </span>
            <h3>แผนที่ Leaflet แบบเรียลไทม์</h3>
            <p>
              เห็นตำแหน่งหมุดสถานที่ เส้นทางถนนเชื่อมต่อ และระยะทางจริงบน OpenStreetMap
              พร้อมคลิกดูข้อมูล ปรับมุมมอง และซูมเส้นทางอัตโนมัติ
            </p>
            <span className="rc-feature-number">02 / LEAFLET MAP &amp; ROUTING</span>
          </article>

          {/* Feature 3 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon rc-icon-lilac">
              <Clock3 size={20} />
            </span>
            <h3>คำนวณเวลา &amp; แจ้งเตือนเวลาเกิน</h3>
            <p>
              แยกการคำนวณเวลาเดินทางบนถนนและเวลาเที่ยวชมแต่ละแห่ง พร้อมระบบแจ้งเตือนสีแดงทันที
              หากเวลาที่ใช้ทั้งหมดเกินกว่าเวลาที่คุณกำหนดไว้
            </p>
            <span className="rc-feature-number">03 / TIME BUDGET CONTROL</span>
          </article>

          {/* Feature 4 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon rc-icon-emerald">
              <Utensils size={20} />
            </span>
            <h3>แนะนำสถานที่ใกล้เคียง</h3>
            <p>
              ค้นพบร้านอาหารเด็ด คาเฟ่ชื่อดัง และสถานที่ท่องเที่ยวใกล้เคียงตามเส้นทาง
              พร้อมปุ่มกดเพิ่มลงในแผนได้ทันที โดยระบบจะคำนวณเส้นทางใหม่ให้อัตโนมัติ
            </p>
            <span className="rc-feature-number">04 / PLACE RECOMMENDATIONS</span>
          </article>

          {/* Feature 5 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon rc-icon-blue">
              <ShieldCheck size={20} />
            </span>
            <h3>สิทธิ์ผู้ใช้งานจากฐานข้อมูล (RBAC)</h3>
            <p>
              Member วางแผนและบันทึกทริป, Staff จัดการสื่อและรีวิว, Admin จัดการสถานที่และบัญชีผู้ใช้
            </p>
            <span className="rc-feature-number">05 / USER ROLES (RBAC)</span>
          </article>

          {/* Feature 6 */}
          <article className="rc-feature-card">
            <span className="rc-feature-icon rc-icon-purple">
              <CarFront size={20} />
            </span>
            <h3>หลากหลายรูปแบบการเดินทาง</h3>
            <p>
              เลือกระหว่างรถยนต์ (Driving), เดินเท้า (Walking) หรือจักรยาน (Cycling)
              พร้อมสลับ Routing Provider ได้ตามความต้องการ
            </p>
            <span className="rc-feature-number">06 / MULTI-MODAL TRAVEL</span>
          </article>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="rc-how">
        <div className="rc-how-inner">
          <div>
            <div className="rc-eyebrow">SIMPLE 4-STEP WORKFLOW</div>
            <h2>
              สี่ขั้นตอนง่าย ๆ
              <br />
              พร้อมออกเดินทางทันที
            </h2>
          </div>
          <div className="rc-steps">
            <div>
              <b>01</b>
              <span>
                <strong>เลือกจุดเริ่มต้นและที่อยากไป</strong>
                <small>กำหนดจุดเริ่มต้น วันที่ เวลาที่มี และเพิ่มสถานที่ท่องเที่ยวหลายแห่ง</small>
              </span>
            </div>
            <div>
              <b>02</b>
              <span>
                <strong>ให้ระบบช่วยจัดลำดับ</strong>
                <small>คลิก Optimize Route เพื่อจัดลำดับด้วย Nearest Neighbor หรือลากจัดเอง</small>
              </span>
            </div>
            <div>
              <b>03</b>
              <span>
                <strong>ดูแผนที่ &amp; เช็กเวลา</strong>
                <small>ตรวจสอบเส้นทางบนแผนที่ Leaflet และดูว่าเวลารวมเกินกว่าที่ตั้งไว้หรือไม่</small>
              </span>
            </div>
            <div>
              <b>04</b>
              <span>
                <strong>บันทึกแผนและออกเดินทาง</strong>
                <small>บันทึกแผนไว้ในเบราว์เซอร์นี้เพื่อเปิดดูภายหลังได้</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bangkok Highlights Preview */}
      <section className="rc-section rc-places-preview">
        <div className="rc-section-heading">
          <div>
            <div className="rc-eyebrow">EXPLORE BANGKOK</div>
            <h2>แลนด์มาร์กตัวอย่างในกรุงเทพฯ</h2>
          </div>
          <p>พิกัดจริง ตรวจสอบความถูกต้อง พร้อมให้คุณเพิ่มลงในทริปได้ทันที</p>
        </div>

        <div className="rc-preview-cards">
          <div className="rc-preview-card">
            <span className="rc-preview-tag">วัดและวัฒนธรรม</span>
            <h3>วัดพระแก้ว &amp; พระบรมมหาราชวัง</h3>
            <p>สถาปัตยกรรมไทยชั้นสูงใจกลางเกาะรัตนโกสินทร์ นมัสการพระพุทธมหามณีรัตนปฏิมากร</p>
            <small>⏱ แวะชม 90 นาที · 13.7516, 100.4927</small>
          </div>

          <div className="rc-preview-card">
            <span className="rc-preview-tag">วัดและวัฒนธรรม</span>
            <h3>วัดอรุณราชวราราม</h3>
            <p>พระปรางค์สีขาวประดับกระเบื้องเคลือบโบราณริมแม่น้ำเจ้าพระยา แลนด์มาร์กระดับโลก</p>
            <small>⏱ แวะชม 60 นาที · 13.7437, 100.4889</small>
          </div>

          <div className="rc-preview-card">
            <span className="rc-preview-tag">ร้านอาหาร</span>
            <h3>เจ๊ไฝ ประตูผี &amp; ผัดไทยทิพย์สมัย</h3>
            <p>สตรีทฟู้ด 1 ดาวมิชลินไข่เจียวปูในตำนาน และผัดไทยเส้นจันท์มันกุ้งห่อไข่ชื่อดัง</p>
            <small>⏱ แวะชม 60-75 นาที · 13.7526, 100.5047</small>
          </div>

          <div className="rc-preview-card">
            <span className="rc-preview-tag">คาเฟ่</span>
            <h3>Factory Coffee &amp; Sarnies</h3>
            <p>กาแฟ Specialty ระดับแชมป์บาริสต้า และคาเฟ่สไตล์ชิโนโปรตุกีสในตึกเก่าย่านเจริญกรุง</p>
            <small>⏱ แวะชม 50-60 นาที · พญาไท &amp; บางรัก</small>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="rc-cta">
        <div>
          <div className="rc-eyebrow">START CRAFTING TODAY</div>
          <h2>
            ทริปวันหยุดในฝันของคุณ
            <br />
            เริ่มต้นวางแผนได้ในไม่กี่คลิก
          </h2>
        </div>
        <Link className="rc-button rc-button-light" href="/create-trip">
          สร้างแผนการเดินทาง <ArrowRight size={17} />
        </Link>
      </section>

      <RoutecraftFooter />
    </main>
  );
}
