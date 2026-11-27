"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Shield,
  User,
  Sparkles,
  Map,
  PlusCircle,
  LogIn,
  LogOut,
  Store,
  Menu,
  X,
} from "lucide-react";
import { hasPermission } from "../../../lib/permissions";

export default function RoutecraftHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [savedCount, setSavedCount] = useState(0);
  const [storageError, setStorageError] = useState("");
  const [account, setAccount] = useState(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [accountError, setAccountError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  useEffect(() => {
    if (!account?.id) return;
    let active = true;

    const syncSavedCount = () => {
      try {
        const savedTrips = JSON.parse(
          window.localStorage.getItem(`routecraft.savedTrips.${account.id}`) || "[]"
        );
        if (!Array.isArray(savedTrips)) {
          throw new Error("Saved trips must be an array");
        }
        setSavedCount(savedTrips.length);
        setStorageError("");
      } catch (error) {
        console.error("Unable to read saved trips", error);
        setStorageError("ไม่สามารถอ่านแผนที่บันทึกไว้ได้");
      }
    };

    Promise.resolve().then(() => {
      if (active) syncSavedCount();
    });
    window.addEventListener("storage", syncSavedCount);
    return () => {
      active = false;
      window.removeEventListener("storage", syncSavedCount);
    };
  }, [account?.id]);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const response = await fetch("/api/me", { cache: "no-store" });
        if (response.status === 401) {
          if (active) setAccount(null);
          return;
        }

        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Unable to load account");
        }
        if (!result.user || typeof result.user.fullname !== "string") {
          throw new Error("Invalid account response");
        }

        if (active) {
          setAccount(result.user);
          setAccountError("");
        }
      } catch (error) {
        console.error("Unable to load RouteCraft account", error);
        if (active) setAccountError("ไม่สามารถตรวจสอบสถานะบัญชีได้");
      } finally {
        if (active) setAccountLoading(false);
      }
    }

    void loadAccount();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setAccountError("");
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Unable to log out");
      }
      setAccount(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Unable to log out from RouteCraft", error);
      setAccountError("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setLoggingOut(false);
    }
  }

  const roleLabels = {
    member: { title: "Member", desc: "วางแผน · บันทึกทริป", icon: User },
    staff: { title: "Staff", desc: "บันทึกทริป · จัดการสื่อและรีวิว", icon: Sparkles },
    admin: { title: "Admin", desc: "จัดการสถานที่ · กลั่นกรองรีวิว", icon: Shield },
    shop: { title: "Shop", desc: "วางแผนทริป · จัดการร้าน", icon: Store },
  };

  const currentRoleInfo = roleLabels[account?.role];
  const RoleIcon = currentRoleInfo?.icon || User;
  const canSaveTrips = hasPermission(account?.role, "routecraft:save");
  const canManagePlaces = hasPermission(account?.role, "routecraft:places:manage");
  const canManageStaffCarousel = hasPermission(account?.role, "staff:manage");
  const canReviewShops = hasPermission(account?.role, "shops:review");

  return (
    <>
      <header className="rc-header">
        <Link className="rc-brand" href="/">
          <span className="rc-brand-mark">
            <Compass size={22} strokeWidth={2.2} />
          </span>
          <span className="rc-brand-text">
            routecraft<span className="rc-brand-period">.</span>
          </span>
        </Link>

        <nav
          id="routecraft-main-navigation"
          className={`rc-nav${menuOpen ? " rc-nav-open" : ""}`}
          aria-label="เมนูหลัก"
        >
          <Link href="/" className={pathname === "/" ? "rc-nav-active" : ""} onClick={() => setMenuOpen(false)}>
            หน้าหลัก
          </Link>
          <Link href="/create-trip" className={pathname === "/create-trip" ? "rc-nav-active" : ""} onClick={() => setMenuOpen(false)}>
            สร้างแผนเที่ยว
          </Link>
          <Link href="/planner" className={pathname === "/planner" ? "rc-nav-active" : ""} onClick={() => setMenuOpen(false)}>
            <Map size={14} className="rc-inline-icon" /> แดชบอร์ดเส้นทาง
          </Link>
          <Link href="/about" className={pathname === "/about" ? "rc-nav-active" : ""} onClick={() => setMenuOpen(false)}>
            เกี่ยวกับเรา
          </Link>
          <Link href="/shops" className={pathname === "/shops" ? "rc-nav-active" : ""} onClick={() => setMenuOpen(false)}>
            <Store size={14} className="rc-inline-icon" /> ร้านค้า
          </Link>
          {canManageStaffCarousel && (
            <Link
              href="/staff"
              className={`rc-staff-nav-link ${pathname === "/staff" ? "rc-nav-active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              จัดการสื่อหน้าแรก
            </Link>
          )}
          {canManagePlaces && (
            <Link
              href="/places-admin"
              className={`rc-admin-nav-link ${pathname === "/places-admin" ? "rc-nav-active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <Shield size={14} className="rc-inline-icon" /> จัดการระบบ (Admin)
            </Link>
          )}
          {canReviewShops && (
            <Link
              href="/admin/shops"
              className={`rc-admin-nav-link ${pathname === "/admin/shops" ? "rc-nav-active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <Shield size={14} className="rc-inline-icon" /> ตรวจสอบร้านค้า
            </Link>
          )}
        </nav>

        <div className="rc-header-actions">
          <button
            type="button"
            className="rc-menu-toggle"
            aria-label={menuOpen ? "ปิดเมนูหลัก" : "เปิดเมนูหลัก"}
            aria-expanded={menuOpen}
            aria-controls="routecraft-main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          {account && currentRoleInfo && (
            <div className="rc-role-container">
              <div
                className={`rc-role-select rc-role-${account.role}`}
                title={`บทบาท ${currentRoleInfo.title} จากฐานข้อมูล`}
              >
                <RoleIcon size={14} className="rc-role-badge-icon" />
                <div className="rc-role-label-group">
                  <span className="rc-role-name">{currentRoleInfo.title}</span>
                  {currentRoleInfo.desc && (
                    <span className="rc-role-subtitle">({currentRoleInfo.desc})</span>
                  )}
                </div>
              </div>
              {canSaveTrips && savedCount > 0 && (
                <Link href="/planner#saved-trips" className="rc-saved-badge" title="ทริปที่คุณบันทึกไว้">
                  บันทึก {savedCount} ทริป
                </Link>
              )}
            </div>
          )}

          <Link className="rc-header-cta" href="/create-trip">
            <PlusCircle size={15} /> <span>วางแผนทริป</span>
          </Link>
          {!accountLoading && (
            <div className="rc-account-actions">
              {account ? (
                <>
                  <span className="rc-account-name" title={account.fullname}>{account.fullname}</span>
                  <button
                    className="rc-account-button"
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-label="ออกจากระบบ"
                    title="ออกจากระบบ"
                  >
                    <LogOut size={15} />
                    <span>{loggingOut ? "กำลังออก..." : "ออกจากระบบ"}</span>
                  </button>
                </>
              ) : (
                <Link className="rc-account-button" href="/login" aria-label="เข้าสู่ระบบ" title="เข้าสู่ระบบ">
                  <LogIn size={15} />
                  <span>เข้าสู่ระบบ</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </header>

      {storageError && (
        <p className="rc-storage-error" role="alert">
          {storageError}
        </p>
      )}
      {accountError && (
        <p className="rc-storage-error" role="alert">
          {accountError}
        </p>
      )}

      {/* Database RBAC Indicator Banner */}
      <div className="rc-demo-note">
        <span className="rc-demo-tag">DATABASE RBAC</span>
        <span>
          Member/Shop วางแผนและบันทึกทริป · Staff จัดการสื่อและรีวิว · Admin จัดการระบบและรีวิว
        </span>
      </div>
    </>
  );
}
