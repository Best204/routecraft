"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { hasPermission } from "../../lib/permissions";

const categoryLabels = {
  general: "General",
  exam: "Exam",
  event: "Event",
};

const blankNews = { title: "", content: "", category: "general" };

export default function NewsBoard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [news, setNews] = useState([]);
  const [form, setForm] = useState(blankNews);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const canManageNews = hasPermission(user?.role, "news:create");
  const canDeleteNews = hasPermission(user?.role, "news:delete");

  const loadData = useCallback(async () => {
    const [meResponse, newsResponse] = await Promise.all([fetch("/api/me"), fetch("/api/news")]);
    const me = await meResponse.json();
    const newsResult = await newsResponse.json();
    if (!meResponse.ok) throw new Error(me.message || "Unable to load account");
    if (!newsResponse.ok) throw new Error(newsResult.message || "Unable to load news");
    setUser(me.user);
    setNews(newsResult.news);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/me"), fetch("/api/news")])
      .then(async ([meResponse, newsResponse]) => {
        const [me, newsResult] = await Promise.all([meResponse.json(), newsResponse.json()]);
        if (!meResponse.ok) throw new Error(me.message || "Unable to load account");
        if (!newsResponse.ok) throw new Error(newsResult.message || "Unable to load news");
        if (active) {
          setUser(me.user);
          setNews(newsResult.news);
        }
      })
      .catch((requestError) => {
        console.error("Unable to load news page", requestError);
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  async function saveNews(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(editingId ? `/api/news/${editingId}` : "/api/news", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to save news");
      setForm(blankNews);
      setEditingId(null);
      await loadData();
    } catch (requestError) {
      console.error("Unable to save news", requestError);
      setError(requestError.message);
    } finally {
      setPending(false);
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setForm({ title: item.title, content: item.content, category: item.category });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteNews(id) {
    if (!window.confirm("Delete this announcement?")) return;
    setError("");
    try {
      const response = await fetch(`/api/news/${id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to delete news");
      await loadData();
    } catch (requestError) {
      console.error("Unable to delete news", requestError);
      setError(requestError.message);
    }
  }

  async function logout() {
    const response = await fetch("/api/logout", { method: "POST" });
    if (!response.ok) {
      setError("Unable to log out. Please try again.");
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand-link" href="/">Faculty Bulletin</Link>
        <nav className="topbar-actions">
          {user && <span className="user-summary">{user.fullname} <span className="role-pill">{user.role}</span></span>}
          {user?.role === "admin" && <Link className="button button-quiet" href="/admin/users">Manage users</Link>}
          <button className="button button-quiet" onClick={logout}>Log out</button>
        </nav>
      </header>

      <section className="page-heading">
        <p className="eyebrow">DIT205 · FACULTY UPDATES</p>
        <h1>News & announcements</h1>
        <p className="muted">Read the latest updates from your faculty.</p>
      </section>

      {error && <p className="form-error notice-error" role="alert">{error}</p>}

      {canManageNews && (
        <section className="panel editor-panel">
          <div className="section-title">
            <div>
              <p className="eyebrow">{editingId ? "UPDATE ANNOUNCEMENT" : "STAFF TOOLS"}</p>
              <h2>{editingId ? "Edit news" : "Post an announcement"}</h2>
            </div>
            {editingId && (
              <button
                className="button button-quiet"
                type="button"
                onClick={() => { setEditingId(null); setForm(blankNews); }}
              >
                Cancel edit
              </button>
            )}
          </div>
          <form className="form-stack" onSubmit={saveNews}>
            <label>
              Title
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
                maxLength={255}
              />
            </label>
            <label>
              Category
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Details
              <textarea
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
                rows={4}
                required
                maxLength={16000}
              />
            </label>
            <button className="button button-primary" disabled={pending}>
              {pending ? "Saving..." : editingId ? "Save changes" : "Publish announcement"}
            </button>
          </form>
        </section>
      )}

      <section className="news-list" aria-live="polite">
        {!user && !error && <p className="muted">Loading announcements...</p>}
        {news.map((item) => (
          <article className="panel news-card" key={item.id}>
            <div className="news-meta">
              <span className="category-tag">{categoryLabels[item.category] || item.category}</span>
              <time dateTime={new Date(item.created_at).toISOString()}>
                {new Date(item.created_at).toLocaleDateString()}
              </time>
            </div>
            {item.image_url && (
              <Image
                className="news-image"
                src={item.image_url}
                alt={item.title}
                width={1600}
                height={900}
                sizes="(max-width: 700px) 100vw, 1040px"
              />
            )}
            <h2>{item.title}</h2>
            <p className="news-content">{item.content}</p>
            {hasPermission(user?.role, "news:update") && (
              <div className="action-row">
                <button className="button button-secondary" onClick={() => startEditing(item)}>Edit</button>
                {canDeleteNews && (
                  <button className="button button-danger" onClick={() => deleteNews(item.id)}>Delete</button>
                )}
              </div>
            )}
          </article>
        ))}
        {user && news.length === 0 && <p className="muted">No announcements yet.</p>}
      </section>
    </main>
  );
}
