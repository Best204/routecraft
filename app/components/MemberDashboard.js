"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function MemberDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/me")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load account");
        if (active) setUser(result.user);
      })
      .catch((requestError) => {
        console.error("Unable to load account", requestError);
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  async function logout() {
    const response = await fetch("/api/logout", { method: "POST" });
    if (!response.ok) {
      setError("Unable to log out. Please try again.");
      return;
    }
    router.push("/login");
    router.refresh();
  }

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!user) return <p className="muted">Loading your account...</p>;

  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand-link" href="/">Faculty Bulletin</Link>
        <button className="button button-quiet" onClick={logout}>Log out</button>
      </header>
      <section className="panel welcome-panel">
        <p className="eyebrow">MEMBER DASHBOARD</p>
        <h1>Hello, {user.fullname}</h1>
        <p className="muted">Signed in as {user.email}</p>
        <p className="role-pill">{user.role}</p>
        <div className="action-row">
          <Link className="button button-primary" href="/news">Open faculty news</Link>
          {user.role === "admin" && (
            <Link className="button button-secondary" href="/admin/users">Manage users</Link>
          )}
        </div>
      </section>
    </main>
  );
}
