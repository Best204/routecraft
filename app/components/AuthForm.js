"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Compass } from "lucide-react";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    let redirectPath = null;

    try {
      const response = await fetch(`/api/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.message || "Something went wrong");
        return;
      }
      redirectPath = isRegister ? "/login" : "/";
    } catch (requestError) {
      console.error("Authentication request failed", requestError);
      setError("Unable to reach the server. Please try again.");
    } finally {
      setPending(false);
    }

    if (redirectPath) window.location.replace(redirectPath);
  }

  return (
    <main className="rc-auth-page">
      <section className="rc-auth-card" aria-labelledby="rc-auth-title">
        <Link className="rc-auth-brand" href="/">
          <span className="rc-auth-brand-mark"><Compass size={21} /></span>
          <span>routecraft<span className="rc-auth-brand-period">.</span></span>
        </Link>
        <p className="rc-auth-eyebrow">ROUTECRAFT ACCOUNT</p>
        <h1 id="rc-auth-title">{isRegister ? "สร้างบัญชี RouteCraft" : "ยินดีต้อนรับกลับ"}</h1>
        <p className="rc-auth-intro">
          {isRegister
            ? "สมัครบัญชีเพื่อกลับเข้าสู่ระบบและวางแผนทริปของคุณ"
            : "เข้าสู่ระบบแล้วเราจะพาคุณกลับไปยัง RouteCraft"}
        </p>
        <form
          className="rc-auth-form"
          onSubmit={handleSubmit}
          onInvalidCapture={() => setError("โปรดกรอกข้อมูลที่จำเป็นให้ครบถ้วนและถูกต้อง")}
        >
          {isRegister && (
            <label className="rc-auth-label">
              ชื่อ-นามสกุล
              <input className="rc-auth-input" name="fullname" type="text" autoComplete="name" required minLength={2} maxLength={255} />
            </label>
          )}
          <label className="rc-auth-label">
            อีเมล
            <input className="rc-auth-input" name="email" type="email" autoComplete="email" required maxLength={255} />
          </label>
          <label className="rc-auth-label">
            รหัสผ่าน
            <input
              className="rc-auth-input"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              minLength={isRegister ? 8 : undefined}
            />
          </label>
          {error && <p className="rc-auth-error" role="alert">{error}</p>}
          <button className="rc-auth-submit" type="submit" disabled={pending}>
            {pending ? "กำลังดำเนินการ..." : isRegister ? "สร้างบัญชี" : "เข้าสู่ระบบ"}
          </button>
        </form>
        <p className="rc-auth-switch">
          {isRegister ? "มีบัญชีแล้ว? " : "ยังไม่มีบัญชี? "}
          <Link href={isRegister ? "/login" : "/register"}>
            {isRegister ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
          </Link>
        </p>
        {isRegister && (
          <p className="rc-auth-note">
            บัญชีใหม่เริ่มต้นด้วยบทบาท Member ซึ่งวางแผนและบันทึกทริปบนอุปกรณ์นี้ได้ หากต้องการจัดการสื่อหรือกลั่นกรองรีวิว โปรดติดต่อผู้ดูแลเพื่อขอสิทธิ์ Staff
          </p>
        )}
        <Link className="rc-auth-back" href="/">
          <ArrowLeft size={15} /> กลับหน้า RouteCraft
        </Link>
      </section>
    </main>
  );
}
