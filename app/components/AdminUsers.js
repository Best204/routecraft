"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  Store,
  UserRound,
  UsersRound,
  BarChart3,
} from "lucide-react";

const roles = ["member", "staff", "admin"];
const roleLabels = { member: "Member", staff: "Staff", admin: "Admin", shop: "Shop" };
const roleDescriptions = [
  { role: "member", icon: UserRound, description: "วางแผนและจัดเส้นทางทริป" },
  { role: "staff", icon: BriefcaseBusiness, description: "บันทึกทริป จัดการสื่อหน้าแรก และกลั่นกรองรีวิว" },
  { role: "admin", icon: ShieldCheck, description: "จัดการสถานที่ บัญชีผู้ใช้ และกลั่นกรองรีวิว" },
  { role: "shop", icon: Store, description: "ใช้สิทธิ์ Member และจัดการข้อมูลร้านที่อนุมัติแล้ว" },
];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingId, setPendingId] = useState(null);

  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/admin/users");
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to load users");
    if (!Array.isArray(result.users)) throw new Error("Invalid users response");
    return result.users;
  }, []);

  useEffect(() => {
    let active = true;
    loadUsers()
      .then((result) => {
        if (active) setUsers(result);
      })
      .catch((requestError) => {
        console.error("Unable to load users", requestError);
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadUsers]);

  async function updateRole(id, role) {
    setPendingId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update role");
      setUsers(await loadUsers());
      setNotice("บันทึกบทบาทใหม่แล้ว สิทธิ์มีผลทันที");
    } catch (requestError) {
      console.error("Unable to update role", requestError);
      setError(requestError.message);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <main className="rc-page rc-admin-page rc-admin-users-page">
      <div className="rc-page-top">
        <Link href="/planner" className="rc-back-link">
          <ArrowLeft size={15} /> กลับแดชบอร์ดแผนที่
        </Link>
        <span className="rc-admin-role-badge">
          <ShieldCheck size={14} /> จัดการสิทธิ์จากฐานข้อมูล
        </span>
      </div>

      <div className="rc-admin-users-heading">
        <span className="rc-admin-users-heading-icon" aria-hidden="true">
          <UsersRound size={25} />
        </span>
        <div className="rc-page-heading">
          <div className="rc-eyebrow">ADMINISTRATION · DATABASE RBAC</div>
          <h1>จัดการบัญชีผู้ใช้</h1>
          <p>ตรวจสอบบัญชีและกำหนดบทบาทให้เหมาะสมกับสิทธิ์ที่แต่ละคนต้องใช้</p>
        </div>
        <div className="rc-admin-users-total" aria-label={`${users.length} บัญชีผู้ใช้`}>
          <strong>{loading ? "—" : users.length}</strong>
          <span>บัญชีผู้ใช้</span>
        </div>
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

      <nav className="rc-admin-tabs" aria-label="ส่วนการจัดการระบบ">
        <Link className="rc-admin-tab-btn" href="/places-admin">
          <MapPin size={16} /> จัดการข้อมูลสถานที่
        </Link>
        <Link className="rc-admin-tab-btn active" href="/admin/users" aria-current="page">
          <UsersRound size={16} /> จัดการบัญชีผู้ใช้
        </Link>
        <Link className="rc-admin-tab-btn" href="/admin/shops">
          <Store size={16} /> คำขอร้านค้า
        </Link>
        <Link className="rc-admin-tab-btn" href="/admin/analytics">
          <BarChart3 size={16} /> สถิติแผนเที่ยว
        </Link>
      </nav>

      <section className="rc-panel rc-users-panel" aria-labelledby="rc-users-title">
        <div className="rc-users-panel-heading">
          <div>
            <div className="rc-eyebrow">USER DIRECTORY</div>
            <h2 id="rc-users-title">บัญชีผู้ใช้ทั้งหมด</h2>
            <p>เปลี่ยนบทบาทได้จากรายการ โดยระบบจะบันทึกสิทธิ์ใหม่ทันที</p>
          </div>
          <span className="rc-users-count">
            <UsersRound size={15} />
            {loading ? "กำลังโหลด" : `${users.length} บัญชี`}
          </span>
        </div>

        {loading ? (
          <div className="rc-users-state">
            <span className="rc-users-loading-mark" aria-hidden="true" />
            กำลังโหลดข้อมูลบัญชีผู้ใช้...
          </div>
        ) : users.length === 0 ? (
          <div className="rc-users-state">
            <UsersRound size={22} />
            ยังไม่มีบัญชีผู้ใช้ในระบบ
          </div>
        ) : (
          <div className="rc-users-table-scroll">
            <table className="rc-users-table">
              <thead>
                <tr>
                  <th scope="col">บัญชีผู้ใช้</th>
                  <th scope="col">อีเมล</th>
                  <th scope="col">บทบาท</th>
                  <th scope="col">วันที่สมัคร</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="rc-user-identity">
                        <span className={`rc-user-avatar rc-user-avatar-${user.role}`} aria-hidden="true">
                          {user.fullname.trim().charAt(0).toUpperCase()}
                        </span>
                        <strong>{user.fullname}</strong>
                      </div>
                    </td>
                    <td className="rc-users-email">{user.email}</td>
                    <td>
                      <div className="rc-users-role-control">
                        {user.role === "shop" ? (
                          <span className="rc-shop-admin-role" title="เปลี่ยนเป็น Shop ได้ผ่านการอนุมัติคำขอร้านค้าเท่านั้น">
                            Shop · อนุมัติแล้ว
                          </span>
                        ) : (
                          <select
                            className={`rc-user-role-select rc-user-role-${user.role}`}
                            aria-label={`บทบาทของ ${user.fullname}`}
                            value={user.role}
                            disabled={pendingId === user.id}
                            onChange={(event) => updateRole(user.id, event.target.value)}
                          >
                            {roles.map((role) => (
                              <option key={role} value={role}>{roleLabels[role]}</option>
                            ))}
                          </select>
                        )}
                        {pendingId === user.id && <span>กำลังบันทึก...</span>}
                      </div>
                    </td>
                    <td className="rc-users-joined">
                      <Clock3 size={14} />
                      {new Date(user.created_at).toLocaleDateString("th-TH", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rc-users-role-guide" aria-label="คำอธิบายบทบาท">
        {roleDescriptions.map(({ role, icon: Icon, description }) => (
          <article className={`rc-users-role-card rc-users-role-card-${role}`} key={role}>
            <span><Icon size={17} /></span>
            <div>
              <strong>{roleLabels[role]}</strong>
              <p>{description}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
