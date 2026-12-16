"use client";
import { GraduationCap, Mail, KeyRound, ArrowRight } from "lucide-react";
import { useState } from "react";
import { auth } from "../../infrastructure/supabase/browser_client";
export function Brand() {
  return (
    <span className="brand line">
      <span>
        <GraduationCap />
      </span>
      QuizLab
    </span>
  );
}
export function Login({ theme }: { theme: React.ReactNode }) {
  const [failure, error] = useState(""),
    [busy, lock] = useState(false);
  return (
    <main className="login">
      <div className="line spread">
        <Brand />
        {theme}
      </div>
      <section className="signin">
        <div className="intro">
          <div className="eyebrow">QUIZLAB / HỌC TẬP NỘI BỘ</div>
          <h1>
            Ôn từng câu.
            <br />
            Vững từng bước.
          </h1>
          <p>Luyện thi chứng chỉ, ghi chú và theo dõi tiến độ của riêng bạn.</p>
          <div className="art" />
        </div>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!auth) return;
            const form = new FormData(e.currentTarget);
            lock(true);
            error("");
            try {
              const res = await auth.signInWithPassword({
                email: String(form.get("email")).trim(),
                password: String(form.get("password")),
              });
              if (res.error)
                error("Kiểm tra email, mật khẩu hoặc quyền truy cập.");
            } catch {
              error("Không kết nối được Supabase.");
            } finally {
              lock(false);
            }
          }}
        >
          <div>
            <h1>Đăng nhập</h1>
            <p>Dùng tài khoản được công ty cấp quyền.</p>
          </div>
          <label>
            Email công ty
            <span className="line field">
              <Mail />
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="ban@congty.com"
                required
              />
            </span>
          </label>
          <label>
            Mật khẩu
            <span className="line field">
              <KeyRound />
              <input
                name="password"
                type="password"
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                required
              />
            </span>
          </label>
          {!auth && (
            <p className="negative">
              Chưa kết nối Supabase. Kiểm tra cấu hình trong README.
            </p>
          )}
          {failure && (
            <p className="negative" role="alert">
              {failure}
            </p>
          )}
          <button className="primary full" disabled={!auth || busy}>
            {busy ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight />
          </button>
          {process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "true" && (
            <button
              type="button"
              className="border"
              onClick={async () => {
                const res = await auth?.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: location.origin },
                });
                if (res?.error) error("Chưa thể đăng nhập Google.");
              }}
            >
              Đăng nhập với Google
            </button>
          )}
        </form>
      </section>
    </main>
  );
}
