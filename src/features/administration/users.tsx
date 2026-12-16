"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { Member } from "../../modules/domain";
import { request, message } from "../client";
import { useWorkspace } from "../workspace";
export function Users() {
  const { actor } = useWorkspace(),
    [items, list] = useState<Member[]>([]),
    [error, fail] = useState("");
  async function update(member?: Member) {
    try {
      fail("");
      list(
        (await request(member ? { op: "member", member } : { op: "members" }))
          .members!,
      );
    } catch (e) {
      fail(message(e));
    }
  }
  useEffect(() => {
    void update();
  }, []);
  return (
    <section className="card stack">
      <Link href="/admin">← Quản lý chứng chỉ</Link>
      <h1>Thành viên</h1>
      <p>
        Thêm email được cấp quyền. Tài khoản mật khẩu cần được tạo trong
        Supabase Auth.
      </p>
      <form
        className="line wrap"
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email"))
            .trim()
            .toLowerCase();
          if (items.some((m) => m.email === email))
            return fail("Email đã tồn tại.");
          void update({ email, admin: false, active: true });
          e.currentTarget.reset();
        }}
      >
        <input name="email" type="email" required placeholder="Email công ty" />
        <button className="primary">Thêm học viên</button>
      </form>
      {error && <p className="negative">{error}</p>}
      {items.map((m) => (
        <div className="tile line wrap" key={m.email}>
          <b className="grow">{m.email}</b>
          <button
            disabled={actor.email === m.email}
            onClick={() => {
              if (confirm("Thay đổi vai trò của " + m.email + "?"))
                void update({ ...m, admin: !m.admin });
            }}
          >
            {m.admin ? "Quản trị viên" : "Học viên"}
          </button>
          <button
            disabled={actor.email === m.email}
            onClick={() => {
              if (confirm("Đổi trạng thái truy cập của " + m.email + "?"))
                void update({ ...m, active: !m.active });
            }}
          >
            {m.active ? "Khóa" : "Mở khóa"}
          </button>
        </div>
      ))}
    </section>
  );
}
