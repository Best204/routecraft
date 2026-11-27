/**
 * RouteCraft - Route Optimization & Time Calculation Utilities
 * ใช้อัลกอริทึม Nearest Neighbor ในการจัดลำดับสถานที่
 * คำนวณระยะทาง Haversine, เวลาเที่ยวชม, และจำลองไทม์ไลน์การเดินทาง
 */

/**
 * คำนวณระยะทางเส้นตรงบนทรงกลมโลก (Haversine formula) ระหว่าง 2 พิกัด
 * หน่วย: กิโลเมตร
 */
export function distanceKm(from, to) {
  if (!from || !to) return 0;
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.lat - from.lat);
  const longitudeDelta = radians(to.lng - from.lng);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * จัดลำดับสถานที่ด้วยอัลกอริทึม Nearest Neighbor (Heuristic TSP)
 * หมายเหตุ: อัลกอริทึมนี้เป็นวิธีประมาณค่า (Heuristic) เพื่อลดระยะทางรวม
 * ไม่รับประกันว่าเป็นคำตอบที่สั้นที่สุดเสมอไป (TSP NP-Hard)
 *
 * @param {Object} start จุดเริ่มต้น { lat, lng, ... }
 * @param {Array} stops รายการสถานที่ปลายทาง
 * @returns {Array} รายการสถานที่ที่จัดลำดับใหม่
 */
export function optimizeNearestNeighbor(start, stops) {
  if (!start || !Array.isArray(stops) || stops.length <= 1) return stops || [];
  const remaining = [...stops];
  const ordered = [];
  let current = start;

  while (remaining.length) {
    let nearestIndex = 0;
    let minDistance = distanceKm(current, remaining[0]);

    for (let index = 1; index < remaining.length; index += 1) {
      const d = distanceKm(current, remaining[index]);
      if (d < minDistance) {
        minDistance = d;
        nearestIndex = index;
      }
    }

    current = remaining.splice(nearestIndex, 1)[0];
    ordered.push(current);
  }

  return ordered;
}

/**
 * รวมเวลาเที่ยวชมสถานที่ทั้งหมด
 * @param {Array} stops
 * @returns {number} เวลาเที่ยวชมรวมเป็นนาที
 */
export function calculateVisitMinutes(stops) {
  if (!Array.isArray(stops)) return 0;
  return stops.reduce((total, stop) => total + Math.max(0, Number(stop.visitMinutes || 0)), 0);
}

/**
 * แปลงจำนวนนาทีเป็นข้อความ "X ชม. Y นาที" หรือ "Y นาที"
 */
export function formatDuration(minutes) {
  const roundedMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(roundedMinutes / 60);
  const remainingMinutes = roundedMinutes % 60;
  if (!hours) return `${remainingMinutes} นาที`;
  if (!remainingMinutes) return `${hours} ชม.`;
  return `${hours} ชม. ${remainingMinutes} นาที`;
}

/**
 * จัดการเวลาแบบ 24-hr string: "09:00" + minutes -> "10:30"
 */
export function addMinutesToTimeString(timeStr = "09:00", minutesToAdd = 0) {
  const [hStr, mStr] = timeStr.split(":");
  let totalMins = (parseInt(hStr, 10) || 9) * 60 + (parseInt(mStr, 10) || 0) + Math.round(minutesToAdd);
  const nextH = Math.floor(totalMins / 60) % 24;
  const nextM = totalMins % 60;
  return `${String(nextH).padStart(2, "0")}:${String(nextM).padStart(2, "0")}`;
}

/**
 * สร้าง Timeline จำลองเวลาเดินทางและเวลาแวะชมแต่ละสถานที่
 */
export function generateTripTimeline(start, stops, legs = [], startTime = "09:00") {
  if (!start || !stops || !stops.length) return [];
  const timeline = [];
  let currentTime = startTime;

  timeline.push({
    type: "start",
    place: start,
    label: "จุดเริ่มต้น",
    time: currentTime,
    departureTime: currentTime,
  });

  stops.forEach((stop, index) => {
    const leg = legs[index] || { durationMinutes: 15, distanceKm: 5 };
    const travelMinutes = Math.round(leg.durationMinutes || 15);
    const arrivalTime = addMinutesToTimeString(currentTime, travelMinutes);
    const departureTime = addMinutesToTimeString(arrivalTime, stop.visitMinutes || 60);

    timeline.push({
      type: "stop",
      ordinal: index + 1,
      place: stop,
      travelMinutes,
      distanceKm: leg.distanceKm || 0,
      arrivalTime,
      visitMinutes: stop.visitMinutes || 60,
      departureTime,
    });

    currentTime = departureTime;
  });

  return timeline;
}
