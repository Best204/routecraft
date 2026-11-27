"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Globe,
  MapPin,
  Phone,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { distanceKm, formatDuration } from "../../lib/routecraft/planner";
import { calculateRoute } from "../../lib/routecraft/routingProvider";
import RouteMap from "./routecraft/RouteMap";
import ShopMap from "./ShopMap";

const emptyProfile = {
  name: "",
  description: "",
  address: "",
  phone: "",
  openingHours: "",
  website: "",
  latitude: "",
  longitude: "",
};

const imageContentTypes = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function profileFrom(source) {
  if (!source) return emptyProfile;
  return {
    name: source.name || "",
    description: source.description || "",
    address: source.address || "",
    phone: source.phone || "",
    openingHours: source.openingHours || "",
    website: source.website || "",
    latitude: String(source.latitude ?? ""),
    longitude: String(source.longitude ?? ""),
  };
}

export default function ShopExperience({ userRole }) {
  const canSubmit = userRole === "member" || userRole === "shop";
  const [shops, setShops] = useState([]);
  const [shopSearch, setShopSearch] = useState("");
  const [mine, setMine] = useState(null);
  const [profile, setProfile] = useState(emptyProfile);
  const [retainedImages, setRetainedImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [myLocation, setMyLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [farthestRoute, setFarthestRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");
  const [selectedShop, setSelectedShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const detailDialogRef = useRef(null);
  const locationRequestId = useRef(0);
  const routeRequestId = useRef(0);
  const openedShopLink = useRef("");

  const loadData = useCallback(async () => {
    setError("");
    const requests = [fetch("/api/shops", { cache: "no-store" })];
    if (canSubmit) requests.push(fetch("/api/shops/mine", { cache: "no-store" }));

    const responses = await Promise.all(requests);
    const results = await Promise.all(responses.map((response) => response.json()));
    const failedIndex = responses.findIndex((response) => !response.ok);
    if (failedIndex !== -1) {
      throw new Error(results[failedIndex].message || "โหลดข้อมูลร้านค้าไม่สำเร็จ");
    }
    if (!Array.isArray(results[0].shops)) {
      throw new Error("รูปแบบข้อมูลร้านค้าจากเซิร์ฟเวอร์ไม่ถูกต้อง");
    }
    routeRequestId.current += 1;
    setFarthestRoute(null);
    setRouteLoading(false);
    setShops(results[0].shops);
    const linkedShopId = window.location.hash.match(/^#shop-(\d+)$/)?.[1];
    if (linkedShopId && openedShopLink.current !== linkedShopId) {
      const linkedShop = results[0].shops.find((item) => String(item.id) === linkedShopId);
      if (linkedShop) {
        openedShopLink.current = linkedShopId;
        setSelectedShop(linkedShop);
      }
    }

    if (canSubmit) {
      const own = results[1];
      setMine(own);
      const application = own.application;
      const source = application?.status === "pending" || application?.status === "rejected"
        ? application
        : own.shop;
      setProfile(profileFrom(source));
      setRetainedImages(own.shop?.images || []);
      setNewImages([]);
    }
  }, [canSubmit]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return undefined;
      return loadData()
        .catch((loadError) => {
          console.error("Unable to load shops", loadError);
          if (active) setError(loadError.message || "โหลดข้อมูลร้านค้าไม่สำเร็จ");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
      locationRequestId.current += 1;
      routeRequestId.current += 1;
    };
  }, [loadData]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (selectedShop && !dialog.open) dialog.showModal();
    else if (!selectedShop && dialog.open) dialog.close();
  }, [selectedShop]);

  function findMyLocation() {
    const requestId = locationRequestId.current + 1;
    locationRequestId.current = requestId;
    routeRequestId.current += 1;
    setMyLocation(null);
    setLocationLoading(true);
    setLocationError("");
    setFarthestRoute(null);
    setRouteLoading(false);
    setRouteError("");

    if (!navigator.geolocation) {
      setLocationLoading(false);
      setLocationError("เบราว์เซอร์ไม่รองรับการระบุตำแหน่ง หรือเว็บไซต์ไม่ได้ใช้ HTTPS/localhost");
      return;
    }

    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (requestId !== locationRequestId.current) return;
          if (
            !Number.isFinite(coords.latitude) ||
            coords.latitude < -90 ||
            coords.latitude > 90 ||
            !Number.isFinite(coords.longitude) ||
            coords.longitude < -180 ||
            coords.longitude > 180
          ) {
            setLocationLoading(false);
            setLocationError("ได้รับพิกัดตำแหน่งที่ไม่ถูกต้อง โปรดลองอีกครั้ง");
            return;
          }

          setMyLocation({
            id: "shop-directory-origin",
            name: "ตำแหน่งของคุณ",
            category: "จุดเริ่มต้น",
            lat: coords.latitude,
            lng: coords.longitude,
            description: "ตำแหน่งปัจจุบันจากอุปกรณ์ของคุณ",
            visitMinutes: 0,
          });
          setLocationLoading(false);
        },
        (geolocationError) => {
          if (requestId !== locationRequestId.current) return;
          locationRequestId.current += 1;
          setLocationLoading(false);
          if (geolocationError.code === 1) {
            setLocationError("ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง โปรดอนุญาตการใช้ตำแหน่งในเบราว์เซอร์");
          } else if (geolocationError.code === 2) {
            setLocationError("ไม่สามารถระบุตำแหน่งของคุณได้ โปรดลองอีกครั้ง");
          } else if (geolocationError.code === 3) {
            setLocationError("ใช้เวลาระบุตำแหน่งนานเกินไป โปรดลองอีกครั้ง");
          } else {
            setLocationError("ไม่สามารถเข้าถึงตำแหน่งของคุณได้ โปรดลองอีกครั้ง");
          }
        },
        { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 },
      );
    } catch (locationRequestError) {
      locationRequestId.current += 1;
      setLocationLoading(false);
      console.error("Unable to request shop directory location", locationRequestError);
      setLocationError("เบราว์เซอร์ไม่สามารถเริ่มระบุตำแหน่งได้ โปรดตรวจสอบการตั้งค่าสิทธิ์");
    }
  }

  function updateProfile(event) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  }

  function addImages(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (retainedImages.length + newImages.length + selected.length > 10) {
      setError("เพิ่มรูปได้สูงสุด 10 ภาพต่อร้าน");
      return;
    }
    setNewImages((current) => [...current, ...selected]);
    setError("");
  }

  function removeNewImage(index) {
    setNewImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
  }

  function removeRetainedImage(id) {
    setRetainedImages((current) => current.filter((image) => image.id !== id));
  }

  async function submitApplication(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const uploadedImageNames = [];
    try {
      for (const image of newImages) {
        const extension = image.name.split(".").pop()?.toLowerCase() || "";
        const contentType = image.type || imageContentTypes[extension];
        const uploadUrlResponse = await fetch("/api/shops/mine/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType, fileSize: image.size }),
        });
        const uploadDetails = await uploadUrlResponse.json();
        if (!uploadUrlResponse.ok) {
          throw new Error(uploadDetails.message || "เตรียมอัปโหลดรูปไม่สำเร็จ");
        }

        uploadedImageNames.push(uploadDetails.fileName);
        const uploadResponse = await fetch(uploadDetails.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: image,
        });
        if (!uploadResponse.ok) {
          throw new Error(`อัปโหลดรูปไม่สำเร็จ (${uploadResponse.status})`);
        }
      }

      const formData = new FormData();
      for (const [key, value] of Object.entries(profile)) {
        formData.append(key, value);
      }
      formData.append("retainedImageIds", JSON.stringify(retainedImages.map((image) => image.id)));
      formData.append("uploadedImageNames", JSON.stringify(uploadedImageNames));

      const response = await fetch("/api/shops/mine", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "ส่งข้อมูลร้านค้าไม่สำเร็จ");
      setNotice(result.message || "ส่งข้อมูลให้ผู้ดูแลตรวจสอบแล้ว");
      await loadData();
    } catch (submitError) {
      console.error("Unable to submit shop details", submitError);
      setError(submitError.message || "ส่งข้อมูลร้านค้าไม่สำเร็จ");
      if (uploadedImageNames.length) {
        try {
          const cleanupResponse = await fetch("/api/shops/mine/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileNames: uploadedImageNames }),
          });
          if (!cleanupResponse.ok) {
            throw new Error(`Image cleanup failed (${cleanupResponse.status})`);
          }
        } catch (cleanupError) {
          console.error("Unable to clean up unsubmitted shop images", cleanupError);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  const application = mine?.application;
  const isPending = application?.status === "pending";
  const imageCount = retainedImages.length + newImages.length;
  const visibleShops = useMemo(() => {
    const query = shopSearch.trim().toLocaleLowerCase();
    if (!query) return shops;
    return shops.filter((shop) =>
      [shop.name, shop.description, shop.address, shop.phone, shop.openingHours, shop.website]
        .some((value) => typeof value === "string" && value.toLocaleLowerCase().includes(query)),
    );
  }, [shopSearch, shops]);
  const farthestShop = useMemo(() => {
    if (!myLocation) return null;
    return shops.reduce((farthest, shop) => {
      const lat = Number(shop.lat);
      const lng = Number(shop.lng);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        return farthest;
      }
      const candidate = { ...shop, lat, lng, distanceFromUser: distanceKm(myLocation, { lat, lng }) };
      return !farthest || candidate.distanceFromUser > farthest.distanceFromUser ? candidate : farthest;
    }, null);
  }, [myLocation, shops]);

  async function showRouteToFarthestShop() {
    if (!myLocation || !farthestShop) return;
    const requestId = routeRequestId.current + 1;
    routeRequestId.current = requestId;
    setRouteLoading(true);
    setRouteError("");
    setFarthestRoute(null);

    try {
      const result = await calculateRoute([myLocation, farthestShop], "driving");
      if (requestId === routeRequestId.current) {
        setFarthestRoute({
          shopId: farthestShop.id,
          origin: myLocation,
          destination: farthestShop,
          ...result,
        });
      }
    } catch (routeCalculationError) {
      console.error("Unable to show route to the farthest shop", routeCalculationError);
      if (requestId === routeRequestId.current) {
        setRouteError("คำนวณเส้นทางไปยังร้านค้าไม่สำเร็จ โปรดลองอีกครั้ง");
      }
    } finally {
      if (requestId === routeRequestId.current) setRouteLoading(false);
    }
  }

  return (
    <main className="rc-page rc-shops-page">
      <div className="rc-page-heading rc-shops-heading">
        <div className="rc-eyebrow"><Store size={14} className="rc-inline-icon" /> LOCAL SHOP DIRECTORY</div>
        <h1>ร้านค้าในแผนที่</h1>
        <p>ค้นหาร้านที่ได้รับอนุมัติ และส่งข้อมูลร้านของคุณให้ผู้ดูแลตรวจสอบ</p>
      </div>

      {error && (
        <div className="rc-form-alert" role="alert">
          <AlertCircle size={16} /> <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rc-success-alert" role="status">
          <CheckCircle2 size={16} /> <span>{notice}</span>
        </div>
      )}

      <section className="rc-shop-directory" aria-label="ร้านค้าที่อนุมัติแล้ว">
        <div className="rc-shop-directory-search">
          <div className="rc-search-input-wrap">
            <Search size={16} className="rc-search-icon" />
            <input
              type="search"
              aria-label="ค้นหาร้านค้า"
              placeholder="ค้นหาชื่อร้าน ที่อยู่ หรือรายละเอียด..."
              value={shopSearch}
              onChange={(event) => setShopSearch(event.target.value)}
            />
          </div>
          <span>
            {shopSearch.trim()
              ? `พบ ${visibleShops.length} จาก ${shops.length} ร้าน`
              : `${shops.length} ร้าน`}
          </span>
        </div>

        <section className="rc-shop-farthest-panel" aria-labelledby="rc-shop-farthest-title" aria-live="polite">
          <div className="rc-shop-farthest-heading">
            <div>
              <div className="rc-eyebrow">FARTHEST SHOP</div>
              <h2 id="rc-shop-farthest-title">ร้านที่อยู่ไกลจากคุณที่สุด</h2>
              <p>จัดอันดับจากระยะเส้นตรงของร้านค้าที่ได้รับอนุมัติทั้งหมด</p>
            </div>
            <button
              type="button"
              className="rc-button rc-button-outline"
              onClick={findMyLocation}
              disabled={locationLoading || loading}
            >
              <MapPin size={16} />
              {locationLoading ? "กำลังระบุตำแหน่ง..." : myLocation ? "อัปเดตตำแหน่ง" : "ค้นหาตำแหน่งของฉัน"}
            </button>
          </div>
          <p className="rc-shop-location-disclosure">
            ขอใช้ตำแหน่งเมื่อกดปุ่มเท่านั้น พิกัดใช้จัดอันดับร้าน และจะส่งไปยัง OSRM Public API เมื่อขอเส้นทาง
          </p>
          {locationLoading && <p className="rc-shop-inline-status" role="status">กำลังค้นหาตำแหน่งของคุณ...</p>}
          {locationError && <p className="rc-shop-inline-error" role="alert">{locationError}</p>}

          {myLocation && farthestShop && (
            <div className="rc-shop-farthest-result">
              {farthestShop.images?.[0] ? (
                <Image
                  src={farthestShop.images[0].url}
                  alt={`รูปร้าน ${farthestShop.name}`}
                  width={112}
                  height={96}
                  unoptimized
                />
              ) : (
                <div className="rc-shop-farthest-placeholder"><Store size={24} /></div>
              )}
              <div className="rc-shop-farthest-details">
                <small>ไกลที่สุด · ประมาณ {farthestShop.distanceFromUser.toFixed(1)} กม. (ระยะเส้นตรง)</small>
                <h3>{farthestShop.name}</h3>
                {farthestShop.address && <span><MapPin size={14} /> {farthestShop.address}</span>}
                <div className="rc-shop-card-actions">
                  <button
                    type="button"
                    className="rc-shop-details-button"
                    onClick={() => setSelectedShop(farthestShop)}
                  >
                    ดูรายละเอียด
                  </button>
                  <button
                    type="button"
                    className="rc-shop-route-button"
                    onClick={showRouteToFarthestShop}
                    disabled={routeLoading}
                  >
                    <ArrowRight size={15} />
                    {routeLoading ? "กำลังหาเส้นทาง..." : "แสดงเส้นทาง"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {myLocation && shops.length > 0 && !farthestShop && (
            <p className="rc-shop-inline-error" role="status">ไม่มีร้านค้าที่มีพิกัดถูกต้องสำหรับคำนวณระยะทาง</p>
          )}
          {myLocation && !loading && shops.length === 0 && (
            <p className="rc-shop-inline-status" role="status">ยังไม่มีร้านค้าที่ได้รับอนุมัติ</p>
          )}
          {routeError && <p className="rc-shop-inline-error" role="alert">{routeError}</p>}
          {farthestRoute && farthestShop?.id === farthestRoute.shopId && (
            <div className="rc-shop-route-result">
              <div className="rc-shop-route-summary">
                <strong>เส้นทางรถยนต์</strong>
                <span>{farthestRoute.distanceKm.toFixed(1)} กม. · {formatDuration(farthestRoute.travelMinutes)}</span>
                <small>{farthestRoute.source}</small>
              </div>
              <RouteMap
                places={[farthestRoute.origin, farthestRoute.destination]}
                legs={farthestRoute.legs}
              />
            </div>
          )}
        </section>

        <div className="rc-shop-map-panel">
          <div className="rc-panel-heading">
            <div>
              <div className="rc-eyebrow">APPROVED SHOPS</div>
              <h2>แผนที่ร้านค้า</h2>
            </div>
            <span className="rc-shop-count">{visibleShops.length} ร้าน</span>
          </div>
          <ShopMap shops={visibleShops} onShopSelect={setSelectedShop} />
        </div>

        <div className="rc-shop-cards">
          {loading ? (
            <p className="rc-loading-state">กำลังโหลดร้านค้า...</p>
          ) : visibleShops.length === 0 ? (
            <p className="rc-empty-state">
              {shops.length ? "ไม่พบร้านค้าที่ตรงกับคำค้นหา" : "ยังไม่มีร้านค้าที่ได้รับอนุมัติ"}
            </p>
          ) : visibleShops.map((shop) => (
            <article className="rc-shop-card" id={`shop-${shop.id}`} key={shop.id}>
              {shop.images[0] ? (
                <Image
                  className="rc-shop-card-image"
                  src={shop.images[0].url}
                  alt={`รูปร้าน ${shop.name}`}
                  width={192}
                  height={192}
                  unoptimized
                />
              ) : (
                <div className="rc-shop-card-placeholder"><Store size={24} /></div>
              )}
              <div className="rc-shop-card-body">
                <h3>{shop.name}</h3>
                {shop.description && <p>{shop.description}</p>}
                {shop.address && <span><MapPin size={14} /> {shop.address}</span>}
                {shop.phone && <span><Phone size={14} /> {shop.phone}</span>}
                {shop.openingHours && <span><Clock3 size={14} /> {shop.openingHours}</span>}
                {shop.website && (
                  <a href={shop.website} target="_blank" rel="noreferrer">
                    <Globe size={14} /> เว็บไซต์/โซเชียล
                  </a>
                )}
                <small>{Number(shop.lat).toFixed(5)}, {Number(shop.lng).toFixed(5)}</small>
                {shop.images.length > 1 && (
                  <div className="rc-shop-thumbnails" aria-label={`รูปภาพ ${shop.images.length} ภาพ`}>
                    {shop.images.slice(1).map((image) => (
                      <Image
                        key={image.id}
                        src={image.url}
                        alt={`รูปร้าน ${shop.name}`}
                        width={68}
                        height={68}
                        unoptimized
                      />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="rc-shop-details-button"
                  onClick={() => setSelectedShop(shop)}
                >
                  ดูรายละเอียด <ArrowRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <dialog
        ref={detailDialogRef}
        className="rc-shop-detail-dialog"
        aria-labelledby="rc-shop-detail-title"
        aria-modal="true"
        onClose={() => setSelectedShop(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {selectedShop && (
          <>
            <div className="rc-shop-detail-heading">
              <div>
                <div className="rc-eyebrow">SHOP DETAILS</div>
                <h2 id="rc-shop-detail-title">{selectedShop.name}</h2>
              </div>
              <button
                type="button"
                className="rc-shop-detail-close"
                aria-label="ปิดรายละเอียดร้านค้า"
                onClick={() => detailDialogRef.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
            {selectedShop.images?.length > 0 ? (
              <div className="rc-shop-detail-images">
                {selectedShop.images.map((image, index) => (
                  <Image
                    key={image.id}
                    src={image.url}
                    alt={`รูปร้าน ${selectedShop.name} ภาพที่ ${index + 1}`}
                    width={320}
                    height={240}
                    unoptimized
                  />
                ))}
              </div>
            ) : (
              <div className="rc-shop-detail-placeholder"><Store size={32} /></div>
            )}
            {selectedShop.description && <p className="rc-shop-detail-description">{selectedShop.description}</p>}
            <div className="rc-shop-detail-info">
              {selectedShop.address && <span><MapPin size={15} /> {selectedShop.address}</span>}
              {selectedShop.phone && <a href={`tel:${selectedShop.phone}`}><Phone size={15} /> {selectedShop.phone}</a>}
              {selectedShop.openingHours && <span><Clock3 size={15} /> {selectedShop.openingHours}</span>}
              {selectedShop.website && (
                <a href={selectedShop.website} target="_blank" rel="noreferrer">
                  <Globe size={15} /> เว็บไซต์/โซเชียล
                </a>
              )}
              <span><MapPin size={15} /> {Number(selectedShop.lat).toFixed(5)}, {Number(selectedShop.lng).toFixed(5)}</span>
            </div>
          </>
        )}
      </dialog>

      {canSubmit && (
        <section id="shop-application" className="rc-panel rc-shop-form-panel" aria-labelledby="rc-shop-form-title">
          <div className="rc-panel-heading">
            <div>
              <div className="rc-eyebrow">{userRole === "shop" ? "MANAGE YOUR SHOP" : "SHOP APPLICATION"}</div>
              <h2 id="rc-shop-form-title">
                {userRole === "shop" ? "ข้อมูลร้านของคุณ" : "สมัครร้านค้า"}
              </h2>
              <p>
                {userRole === "shop"
                  ? "การแก้ไขข้อมูลและรูปจะรออนุมัติก่อน โดยข้อมูลเดิมยังแสดงบนแผนที่"
                  : "เมื่อได้รับอนุมัติ บัญชีจะเปลี่ยนเป็น Shop และร้านจะแสดงบนแผนที่"}
              </p>
            </div>
            {application?.status && (
              <span className={`rc-shop-status rc-shop-status-${application.status}`}>
                {application.status === "pending"
                  ? "กำลังรออนุมัติ"
                  : application.status === "rejected"
                    ? "ต้องแก้ไขและส่งใหม่"
                    : "อนุมัติแล้ว"}
              </span>
            )}
          </div>

          {application?.status === "rejected" && application.rejectionReason && (
            <div className="rc-shop-rejection" role="status">
              <strong>ข้อเสนอแนะจากผู้ดูแล</strong>
              <p>{application.rejectionReason}</p>
            </div>
          )}

          {isPending && (
            <div className="rc-shop-pending-note" role="status">
              <Clock3 size={17} /> คำขออยู่ระหว่างตรวจสอบ คุณจะส่งคำขอใหม่ได้หลังผู้ดูแลพิจารณา
            </div>
          )}
          {isPending && application.images.length > 0 && (
            <div className="rc-shop-pending-images" aria-label="รูปที่ส่งให้ผู้ดูแลตรวจสอบ">
              <strong>รูปที่ส่งให้ตรวจสอบ ({application.images.length}/10)</strong>
              <div className="rc-shop-review-images">
                {application.images.map((image) => (
                  <Image
                    key={image.id}
                    src={image.url}
                    alt="รูปที่แนบมากับคำขอร้านค้า"
                    width={172}
                    height={136}
                    unoptimized
                  />
                ))}
              </div>
            </div>
          )}

          <form className="rc-shop-form" onSubmit={submitApplication}>
            <fieldset disabled={saving || isPending}>
              <div className="rc-shop-form-grid">
                <label className="rc-field">
                  <span className="rc-field-label">ชื่อร้าน *</span>
                  <input name="name" value={profile.name} onChange={updateProfile} maxLength={255} required />
                </label>
                <label className="rc-field">
                  <span className="rc-field-label">เบอร์โทรศัพท์</span>
                  <input name="phone" value={profile.phone} onChange={updateProfile} maxLength={50} />
                </label>
                <label className="rc-field rc-shop-field-wide">
                  <span className="rc-field-label">รายละเอียดร้าน</span>
                  <textarea name="description" value={profile.description} onChange={updateProfile} maxLength={2000} rows={4} />
                </label>
                <label className="rc-field rc-shop-field-wide">
                  <span className="rc-field-label">ที่อยู่</span>
                  <input name="address" value={profile.address} onChange={updateProfile} maxLength={255} />
                </label>
                <label className="rc-field">
                  <span className="rc-field-label">เวลาเปิด-ปิด</span>
                  <input name="openingHours" value={profile.openingHours} onChange={updateProfile} maxLength={255} placeholder="เช่น ทุกวัน 09:00–18:00" />
                </label>
                <label className="rc-field">
                  <span className="rc-field-label">เว็บไซต์หรือโซเชียล</span>
                  <input name="website" type="url" value={profile.website} onChange={updateProfile} maxLength={500} placeholder="https://" />
                </label>
                <label className="rc-field">
                  <span className="rc-field-label">ละติจูด *</span>
                  <input name="latitude" type="number" step="any" min="-90" max="90" value={profile.latitude} onChange={updateProfile} required />
                </label>
                <label className="rc-field">
                  <span className="rc-field-label">ลองจิจูด *</span>
                  <input name="longitude" type="number" step="any" min="-180" max="180" value={profile.longitude} onChange={updateProfile} required />
                </label>
              </div>

              <div className="rc-shop-image-field">
                <div>
                  <strong>รูปร้าน ({imageCount}/10)</strong>
                  <p>รองรับ JPEG, PNG และ WebP ขนาดไม่เกิน 5 MB ต่อภาพ</p>
                </div>
                <label className="rc-shop-add-image">
                  <Plus size={16} /> เพิ่มรูป
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={addImages}
                    disabled={imageCount >= 10}
                  />
                </label>
              </div>

              {(retainedImages.length > 0 || newImages.length > 0) && (
                <div className="rc-shop-image-list">
                  {retainedImages.map((image) => (
                    <div className="rc-shop-image-item" key={`stored-${image.id}`}>
                      <Image
                        src={image.url}
                        alt="รูปร้านที่บันทึกไว้"
                        width={172}
                        height={152}
                        unoptimized
                      />
                      <button type="button" onClick={() => removeRetainedImage(image.id)} aria-label="นำรูปเดิมออกจากคำขอ">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {newImages.map((image, index) => (
                    <div className="rc-shop-new-image" key={`${image.name}-${index}`}>
                      <span>{image.name}</span>
                      <button type="button" onClick={() => removeNewImage(index)} aria-label={`นำ ${image.name} ออก`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button className="rc-primary-btn rc-shop-submit" type="submit" disabled={saving}>
                <CheckCircle2 size={16} />
                {saving ? "กำลังส่ง..." : userRole === "shop" ? "ส่งข้อมูลแก้ไขให้ตรวจสอบ" : "ส่งคำขอสมัครร้าน"}
              </button>
            </fieldset>
          </form>
        </section>
      )}

    </main>
  );
}
