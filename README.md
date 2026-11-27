# RouteCraft – Travel Route Planning Website

RouteCraft คือเว็บไซต์สำหรับวางแผนการเดินทางท่องเที่ยวหลายสถานที่ (Multi-Destination Itinerary Planner) พัฒนาตามแนวคิด Modern Travel Technology ช่วยให้นักเดินทางจัดลำดับจุดหมายปลายทาง คำนวณเวลาการเดินทางและเวลาเที่ยวชม พร้อมแสดงเส้นทางและหมุดบนแผนที่ Leaflet ในหน้าเดียว

---

## 1. จุดเด่นของเว็บไซต์ (Core Features)

- **Route Optimization**: จัดลำดับสถานที่อัตโนมัติด้วยอัลกอริทึม **Nearest Neighbor (Heuristic TSP)** เริ่มต้นจากจุดที่ผู้ใช้กำหนดเพื่อลดระยะทางรวม และผู้ใช้สามารถลากสลับหรือปรับลำดับเองได้ตลอดเวลา
- **Interactive Leaflet Map**: แสดงหมุดเริ่มต้น (S) และหมุดลำดับสถานที่ (1, 2, 3...) พร้อมเส้นทางถนนจริง (Polyline) และการซูมจัดมุมมองอัตโนมัติ (FitBounds)
- **Time Calculation & Budget Warning**: รถยนต์ใช้เวลาเส้นทางจาก OSRM ส่วนเดินเท้า/จักรยานประมาณเวลาจากระยะทางด้วยความเร็วเฉลี่ย 4.5/14 กม.ต่อชั่วโมง เพื่อไม่ให้เวลาโปรไฟล์รถยนต์ทำให้ผลคลาดเคลื่อน พร้อมรวมเวลาเที่ยวชมและเตือนเมื่อเกินเวลาที่กำหนด
- **Place Recommendation**: แนะนำสถานที่ท่องเที่ยว ร้านอาหาร และคาเฟ่ใกล้เคียงตามเส้นทาง พร้อมปุ่มเพิ่มลงในแผนได้ทันที โดยระบบจะคำนวณเส้นทางและเวลาใหม่ให้อัตโนมัติ
- **Destination Carousel**: Carousel ภาพสถานที่ท่องเที่ยวบนหน้าแรก พร้อมสลับสไลด์อัตโนมัติ/ด้วยตนเองและปุ่มเริ่มวางแผนทริป
- **Database RBAC (Role-Based Access Control)**: ทุกหน้า RouteCraft ต้องเข้าสู่ระบบด้วยบัญชี MySQL/TiDB ก่อน:
  - **Member**: สร้างแผน จัดเส้นทาง และบันทึก/เปิด/ลบทริปของบัญชีตนเองในเบราว์เซอร์
  - **Staff**: ใช้งานได้เหมือน Member และจัดการสื่อหน้าแรก/กลั่นกรองรีวิว
  - **Shop**: ใช้งานทั่วไปเหมือน Member และจัดการข้อมูลร้านของตนเอง โดยข้อมูลใหม่/ข้อมูลแก้ไขต้องผ่านการอนุมัติ
  - **Admin**: ใช้งานได้เหมือน Staff, จัดการสถานที่และบัญชี พร้อมดูสถานที่ที่ถูกเลือกลงแผนบ่อยและคำค้นหาที่ไม่พบผลลัพธ์

ฐานข้อมูลเดิมให้อัปเดต role ด้วย `database/migrate-student-to-member.sql` ก่อนใช้งาน โดยข้อมูลบัญชีและรหัสผ่านเดิมจะยังคงอยู่
ข้อมูลสถานที่ตั้งต้นและสถานที่ที่ Admin เพิ่มจัดเก็บใน `places`; ข้อมูลร้านที่อนุมัติจัดเก็บแยกใน `shops` บน MySQL/TiDB
คำขอและรูปภาพร้านเก็บในตาราง `shop_applications`, `shop_images` และ `shop_application_images`; อัปโหลดได้สูงสุด 10 ภาพต่อคำขอ (JPEG/PNG/WebP ไม่เกิน 5 MB ต่อภาพ)
รูปภาพร้านค้า Carousel และภาพหน้าหลักจัดเก็บใน Vercel Blob แบบ Private ส่วน MySQL/TiDB เก็บ metadata และชื่อไฟล์ โดยรูปคำขอร้านค้าอัปโหลดจากเบราว์เซอร์ตรงไป Blob เพื่อรองรับข้อจำกัด request body ของ Vercel Functions
ก่อนใช้งาน production ให้สร้าง Vercel Blob store แบบ Private และเชื่อมต่อกับโปรเจกต์ในทุก environment ที่ต้องการใช้; สำหรับ local development ให้เชื่อม Development environment และรัน `vercel env pull`

---

## 2. หน้าหลักของระบบ (Main Pages)

1. **Page 1: Home (`/`)**
   - Navbar พร้อมโลโก้ RouteCraft ชื่อบัญชี บทบาทจากฐานข้อมูล และปุ่มออกจากระบบ
   - Hero Carousel ภาพสถานที่ท่องเที่ยวแนะนำ พร้อมสลับสไลด์และลิงก์ไปวางแผนทริป
   - Hero Section พร้อมสโลแกนและปุ่ม Start Planning
   - ภาพประกอบแผนที่เส้นทางแบบโต้ตอบ (Interactive Route Preview)
   - ส่วนแนะนำความสามารถหลัก (Core Capabilities)
   - ขั้นตอนการใช้งาน 4 ขั้นตอน (Workflow Steps)
   - ตัวอย่างแลนด์มาร์กสำคัญในกรุงเทพฯ และ Footer

2. **Page 2: Create Trip (`/create-trip`)**
   - กำหนดชื่อทริป วันที่เดินทาง (Validation >= วันปัจจุบัน)
   - กำหนดเวลาที่มีสำหรับการเดินทาง (3 - 24 ชั่วโมง)
   - เลือกรูปแบบการเดินทาง: รถยนต์ (Driving), เดินเท้า (Walking), จักรยาน (Cycling)
   - เลือกจุดเริ่มต้น (Starting Point) และจุดแวะปลายทางหลายแห่ง
   - ค้นหาสถานที่และกรองตามหมวดหมู่ (วัดและวัฒนธรรม, ร้านอาหาร, คาเฟ่, ช้อปปิ้ง)
   - ปรับเวลาเที่ยวชมแต่ละสถานที่ (Visit Duration)
   - ปุ่ม Optimize Route (Nearest Neighbor)
   - ตรวจสอบ Validation ห้ามเลือกสถานที่ซ้ำ และแจ้งเตือนเมื่อกรอกข้อมูลไม่ครบ

3. **Page 3: Trip Planner Dashboard (`/planner`)**
   - ออกแบบ Layout 3 คอลัมน์ Desktop-First (1440px)
   - **คอลัมน์ซ้าย**: รายละเอียดทริป, จุดเริ่มต้น, รายการสถานที่ตามลำดับ, ปรับเวลาเที่ยวชม, ปุ่มเลื่อนขึ้น/ลง/ลบ, ปุ่ม Optimize, และมุมมองจำลองไทม์ไลน์เวลา (Estimated Timeline)
   - **คอลัมน์กลาง**: แผนที่ Leaflet OpenStreetMap, หมุดกำหนดตำแหน่ง (S, 1, 2...), เส้นทาง Polyline, Popup รายละเอียดสถานที่, และสถานะ Routing Engine
   - **คอลัมน์ขวา**: การ์ดสรุปเวลาเดินทาง เวลาเที่ยวชม ระยะทางรวม และเวลารวมเทียบกับเวลาที่มี พร้อมแถบ Progress และการ์ดแจ้งเตือนเวลาเกิน, ส่วนแนะนำสถานที่ใกล้เคียง (Recommended Places) พร้อมปุ่มเพิ่มลงในแผน, และส่วนทริปที่บันทึกไว้ (Saved Trips) สำหรับ Staff/Admin

4. **Page 4: About (`/about`)**
   - RouteCraft คืออะไร
   - ปัญหาที่ต้องการแก้ไข (Travel Backtracking & Time Overages)
   - วัตถุประสงค์ของเว็บไซต์
   - วิธีการทำงานของระบบ (Nearest Neighbor, Haversine Formula, OSRM Integration)
   - ข้อจำกัดและความโปร่งใสของอัลกอริทึม (Heuristic TSP Disclaimer)

5. **Page 5: Admin Center (`/places-admin`)**
   - เข้าได้เฉพาะบัญชี Admin ตาม role ในฐานข้อมูล
   - ดูสถานที่ตั้งต้นและเพิ่ม/ลบสถานที่ในฐานข้อมูล MySQL/TiDB
   - จัดการบัญชีและบทบาทจริงที่ `/admin/users`
   - ดูสถานที่ที่ผู้ใช้เลือกลงแผนบ่อย คำค้นหาที่ไม่พบผลลัพธ์ และเลือกช่วงเวลา 7 หรือ 30 วันที่ `/admin/analytics`
6. **Shop Directory (`/shops`)**
   - แสดงร้านที่อนุมัติแล้วบนแผนที่ พร้อมข้อมูลติดต่อและรูปภาพ
   - Member ส่งคำขอร้านได้; หลังอนุมัติ role จะเปลี่ยนเป็น Shop
   - Shop ส่งข้อมูลหรือรูปที่แก้ไขให้ตรวจสอบ โดยข้อมูลเดิมยังแสดงระหว่างรอ
7. **Shop Review (`/admin/shops`)**
   - Admin อนุมัติหรือปฏิเสธคำขอร้านก่อนเผยแพร่
8. **Staff Carousel Manager (`/staff`)**
   - เข้าได้เฉพาะ role Staff; เพิ่ม ลบ และแก้ไขภาพพื้นหลัง ตำแหน่ง ข้อความ และปุ่มของ Carousel
   - Admin กำหนด role Staff ผ่านหน้า `/admin/users`; ไม่มีการอนุมัติโพสต์ร้านในฟีเจอร์นี้

---

## 3. โครงสร้างไฟล์ (Code Structure)

```text
├── app/
│   ├── about/page.js                      # Page 4: ข้อมูลเกี่ยวกับ RouteCraft
│   ├── components/
│   │   └── routecraft/
│   │       ├── CreateTripForm.js          # ฟอร์มสร้างทริป ค้นหาสถานที่ และตัวกรอง
│   │       ├── RoutecraftFooter.js        # ส่วนท้ายของเว็บไซต์
│   │       ├── RoutecraftHeader.js        # แถบเมนู บัญชีผู้ใช้ และ DB role
│   │       ├── RouteMap.js                # แผนที่ Leaflet พร้อม Polyline และ Markers
│   │       └── TripPlanner.js             # แดชบอร์ด 3 คอลัมน์สำหรับจัดการทริป
│   ├── create-trip/page.js                # Page 2: หน้าสร้างทริป
│   ├── globals.css                        # Design System, Responsive & Layout 1440px
│   ├── layout.js                          # Root Layout (รองรับ Next 16)
│   ├── page.js                            # Page 1: หน้าแรก (Home Page)
│   ├── places-admin/page.js               # Page 5: ป้องกันด้วย Admin role จากฐานข้อมูล
│   └── planner/page.js                    # Page 3: หน้าแดชบอร์ดแผนการเดินทาง
├── lib/
│   └── routecraft/
│       ├── auth.js                        # ตรวจ session และสิทธิ์ RouteCraft จากฐานข้อมูล
│       ├── places.mjs                     # ข้อมูลสถานที่ตั้งต้นสำหรับ seed เข้า MySQL/TiDB
│       ├── planner.js                     # Nearest Neighbor, Haversine, ไทม์ไลน์ และคำนวณเวลา
│       └── routingProvider.js             # Pluggable Routing Provider (OSRM + Heuristic Fallback)
├── scripts/
│   └── prebuild.js                        # สคริปต์เตรียมไดเรกทอรีสำหรับ Next.js build
├── package.json
└── README.md
```

---

## 4. ข้อมูลตัวอย่างสถานที่ (Bangkok Landmark Sample Data)

ใช้พิกัดจริงตามมาตรฐาน WGS84 (ห้ามสุ่มพิกัด):
- **Siam Paragon**: 13.7462, 100.5347 (ช้อปปิ้ง)
- **Wat Phra Kaew (วัดพระแก้ว)**: 13.7516, 100.4927 (วัดและวัฒนธรรม)
- **Wat Pho (วัดโพธิ์)**: 13.7465, 100.4933 (วัดและวัฒนธรรม)
- **Wat Arun (วัดอรุณ)**: 13.7437, 100.4889 (วัดและวัฒนธรรม)
- **ICONSIAM**: 13.7267, 100.5107 (ช้อปปิ้ง)
- **Wat Saket (ภูเขาทอง)**: 13.7538, 100.5066 (วัดและวัฒนธรรม)
- **Jim Thompson House**: 13.7493, 100.5284 (วัฒนธรรม)
- **BACC หอศิลป์กรุงเทพฯ**: 13.7467, 100.5304 (สถานที่ท่องเที่ยว)
- **สวนลุมพินี**: 13.7314, 100.5417 (ธรรมชาติ)
- **ตลาดนัดจตุจักร**: 13.7999, 100.5501 (ตลาด)
- **เยาวราช Chinatown**: 13.7412, 100.5083 (ตลาด/สตรีทฟู้ด)
- **เจ๊ไฝ ประตูผี**: 13.7526, 100.5047 (ร้านอาหารมิชลิน)
- **ผัดไทยทิพย์สมัย**: 13.7527, 100.5048 (ร้านอาหาร)
- **The Deck by Arun Residence**: 13.7445, 100.4909 (ร้านอาหาร)
- **Factory Coffee พญาไท**: 13.7580, 100.5342 (คาเฟ่)
- **Nana Coffee Roasters อารีย์**: 13.7844, 100.5442 (คาเฟ่)
- **Sarnies Bangkok เจริญกรุง**: 13.7198, 100.5152 (คาเฟ่)
- **Wallflowers Cafe เยาวราช**: 13.7401, 100.5139 (คาเฟ่)

---

## 5. การติดตั้งและการรันระบบ (Run Locally)

### ข้อกำหนด
- Node.js 18+ ขึ้นไป

### คำสั่ง
```powershell
# ติดตั้ง Dependencies
npm install

# สร้างตาราง places และเพิ่มสถานที่ตั้งต้นลง TiDB (กำหนด DB_* ใน .env.local ก่อน)
npm run db:migrate:places

# เพิ่มตารางรีวิวสถานที่
npm run db:migrate:place-reviews

# สร้างตารางสำหรับสถิติแผนท่องเที่ยวและการค้นหา
npm run db:migrate:analytics

# เพิ่ม role shop และตารางร้านค้าลง TiDB
npm run db:migrate:shops

# เพิ่ม Carousel manager ให้ Staff และแปลง role stuff เดิมเป็น staff
npm run db:migrate:staff-carousel

# เพิ่มตารางแกลเลอรีและรูปอินโฟกราฟิกตัวอย่างบนหน้าหลัก
npm run db:migrate:homepage-gallery

# รันโหมด Development (รันที่พอร์ต 3000)
npm run dev

# ตรวจสอบโค้ดและไวยากรณ์ด้วย ESLint
npm run lint

# ทดสอบคอมไพล์โปรดักชัน
npm run build
```

เปิดเว็บเบราว์เซอร์ไปที่: `http://localhost:3000`

ผู้ใช้บทบาท Staff จัดการภาพอินโฟกราฟิกหน้าหลักได้ที่ `/staff` โดยอัปโหลดภาพพร้อมข้อความอธิบาย หรือลบภาพที่ไม่ต้องการ รูปจะแสดงเต็มภาพโดยไม่ถูกครอป
