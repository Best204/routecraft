import { distanceKm } from "./planner";

/**
 * RouteCraft - Routing API Service Adapter
 * รองรับการเปลี่ยน Provider (OSRM, Custom Endpoint, หรือ Straight-line Fallback)
 * ออกแบบในรูปแบบ Strategy Pattern ตามสถาปัตยกรรม Pluggable Provider
 */

const publicOsrmUrl = "https://router.project-osrm.org";
const modeSpeedsKmh = { driving: 28, walking: 4.5, cycling: 14 };
const maxWaitMs = 6000;

function estimateDurationMinutes(distanceKm, mode) {
  const speedKmh = modeSpeedsKmh[mode] || 25;
  return (distanceKm / speedKmh) * 60;
}

/**
 * ผู้ให้บริการที่ 1: Straight-line Heuristic Estimation (Fallback Provider)
 * ทำงานได้ตลอดเวลา แม้ไม่มีการเชื่อมต่อเครือข่าย หรือ Provider หลักไม่ตอบสนอง
 */
export const estimateRoutingProvider = {
  name: "Estimate (Heuristic)",
  async route(places, mode = "driving") {
    if (places.length < 2) return { legs: [], distanceKm: 0, travelMinutes: 0, source: "estimate" };
    const legs = places.slice(1).map((place, index) => {
      const from = places[index];
      const directDist = distanceKm(from, place);
      // เผื่อความคดเคี้ยวของถนน (Road Tortuosity Factor): รถยนต์ x1.35, เดิน x1.2, จักรยาน x1.25
      const factor = mode === "walking" ? 1.2 : mode === "cycling" ? 1.25 : 1.35;
      const roadDistance = directDist * factor;
      const durationMinutes = estimateDurationMinutes(roadDistance, mode);
      return {
        distanceKm: roadDistance,
        durationMinutes,
        geometry: [
          [from.lat, from.lng],
          [place.lat, place.lng],
        ],
      };
    });
    return {
      legs,
      distanceKm: legs.reduce((sum, leg) => sum + leg.distanceKm, 0),
      travelMinutes: legs.reduce((sum, leg) => sum + leg.durationMinutes, 0),
      source: "Straight-line Fallback",
    };
  },
};

/**
 * ผู้ให้บริการที่ 2: OSRM Routing Provider (Open Source Routing Machine)
 */
export const osrmRoutingProvider = {
  name: "OSRM Public API",
  async route(places, mode = "driving") {
    if (places.length < 2) return { legs: [], distanceKm: 0, travelMinutes: 0, source: "OSRM" };

    const baseUrl = process.env.NEXT_PUBLIC_ROUTING_URL || publicOsrmUrl;
    const coordinates = places.map((place) => `${place.lng},${place.lat}`).join(";");
    const osrmProfile = mode === "walking" ? "foot" : mode === "cycling" ? "bicycle" : "driving";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), maxWaitMs);

    try {
      const url = `${baseUrl.replace(/\/$/, "")}/route/v1/${osrmProfile}/${coordinates}?overview=full&geometries=geojson&steps=true`;
      const response = await fetch(url, { signal: controller.signal });

      if (!response.ok) throw new Error(`OSRM service responded with HTTP ${response.status}`);
      const data = await response.json();

      if (data.code !== "Ok" || !data.routes?.[0]?.legs || data.routes[0].legs.length !== places.length - 1) {
        throw new Error("OSRM service returned an incomplete route response");
      }

      const legs = data.routes[0].legs.map((leg, index) => {
        const stepCoordinates = leg.steps?.flatMap((step) =>
          step.geometry.coordinates.map(([lng, lat]) => [lat, lng])
        ) || [];
        const distanceKm = leg.distance / 1000;

        return {
          distanceKm,
          durationMinutes:
            mode === "driving"
              ? leg.duration / 60
              : estimateDurationMinutes(distanceKm, mode),
          geometry:
            stepCoordinates.length > 1
              ? stepCoordinates
              : [
                  [places[index].lat, places[index].lng],
                  [places[index + 1].lat, places[index + 1].lng],
                ],
        };
      });

      return {
        legs,
        distanceKm: legs.reduce((sum, leg) => sum + leg.distanceKm, 0),
        travelMinutes: legs.reduce((sum, leg) => sum + leg.durationMinutes, 0),
        source: "OSRM Live",
      };
    } finally {
      clearTimeout(timeout);
    }
  },
};

/**
 * Map ของผู้ให้บริการที่ลงทะเบียนไว้
 */
export const availableProviders = {
  osrm: osrmRoutingProvider,
  estimate: estimateRoutingProvider,
};

/**
 * ฟังก์ชันกลางคำนวณเส้นทาง (Routing Facade)
 * ลองเรียก OSRM ก่อน หากเกิดข้อผิดพลาดหรือออฟไลน์ ให้สลับเป็น Estimate Provider อัตโนมัติ
 */
export async function calculateRoute(places, mode = "driving", providerKey = "osrm") {
  if (!places || places.length < 2) {
    return { legs: [], distanceKm: 0, travelMinutes: 0, source: "estimate" };
  }

  const selectedProvider = availableProviders[providerKey] || osrmRoutingProvider;

  try {
    return await selectedProvider.route(places, mode);
  } catch (error) {
    console.warn(`Routing provider ${selectedProvider.name} unavailable; falling back to heuristic estimate.`, error);
    return await estimateRoutingProvider.route(places, mode);
  }
}
