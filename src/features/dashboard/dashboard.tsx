"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  X,
  BookOpenText,
} from "lucide-react";
import { Button, buttonVariants } from "../../components/ui/button";
import { CertificateLogo } from "../certificate/logo";
import { usePagination } from "../pagination";
import { useWorkspace } from "../workspace";
function normalized(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("đ", "d");
}
export function Dashboard() {
  const { courses, actor } = useWorkspace();
  const [query, search] = useState(""),
    [role, choose] = useState(""),
    [provider, select] = useState("");
  const all = courses.filter((c) => c.ids.length && c.isPublished !== false);
  const visible = all.filter(
    (c) =>
      (!role || c.roles?.includes(role)) &&
      (!provider || c.provider === provider) &&
      normalized(
        [c.title, c.code, c.provider, c.category, ...(c.roles ?? [])].join(" "),
      ).includes(normalized(query.trim())),
  );
  const page = usePagination(visible, JSON.stringify([query, role, provider]));
  function filters(
    label: string,
    values: string[],
    value: string,
    set: (key: string) => void,
  ) {
    const Icon = label === "Vai trò" ? BriefcaseBusiness : Building2;
    return (
      <div className="filter-row">
        <b className="line">
          <Icon />
          {label}
        </b>
        <div className="line wrap">
          {["", ...new Set(values.filter(Boolean))].map((key) => (
            <Button
              key={key}
              variant={key === value ? "chosen" : "chip"}
              aria-pressed={key === value}
              onClick={() => set(key)}
            >
              {key || "Tất cả"}
            </Button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="dashboard" data-paged>
      <section className="catalog-banner">
        <h1>Hôm nay bạn muốn ôn gì?</h1>
        <div className="line search">
          <Search />
          <input
            aria-label="Tìm chứng chỉ"
            placeholder="Tìm theo tên, mã chứng chỉ hoặc vai trò"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && (
            <button aria-label="Xóa tìm kiếm" onClick={() => search("")}>
              <X />
            </button>
          )}
        </div>
      </section>
      <div className="line heading">
        <h2>Danh sách chứng chỉ</h2>
        <span aria-live="polite">{visible.length}</span>
      </div>
      <div className="filters">
        {filters(
          "Vai trò",
          all.flatMap((c) => c.roles ?? []),
          role,
          choose,
        )}
        {filters(
          "Nhà cung cấp",
          all.map((c) => c.provider ?? ""),
          provider,
          select,
        )}
      </div>
      <div className="catalog-grid">
        {page.rows.map((c) => {
          const done = c.ids.filter(
            (n) => c.study.last[n] !== undefined,
          ).length;
          return (
            <article key={c.id} className="card">
              <div className="line course-title">
                <CertificateLogo logo={c.logo} />
                <div className="grow">
                  <small>
                    {[c.provider, c.code].filter(Boolean).join(" · ")}
                  </small>
                  <h3>{c.title}</h3>
                </div>
              </div>
              <div className="line spread course-count">
                <b className="line">
                  <BookOpenText />
                  {c.ids.length} câu hỏi
                </b>
                <small>
                  Đã làm {done}/{c.ids.length}
                </small>
              </div>
              <progress value={done} max={c.ids.length} aria-label="Tiến độ" />
              <Link className={buttonVariants()} href={"/certificates/" + c.id}>
                {done || (c.study.runs[0] && !c.study.runs[0].ended)
                  ? "Tiếp tục ôn luyện"
                  : "Bắt đầu ôn luyện"}
                <ArrowRight />
              </Link>
            </article>
          );
        })}
      </div>
      {page.controls}
      {!visible.length && (
        <section className="card empty stack">
          <h2>
            {all.length
              ? "Không tìm thấy chứng chỉ"
              : "Chưa có chứng chỉ được phát hành"}
          </h2>
          {all.length ? (
            <Button
              onClick={() => {
                choose("");
                select("");
                search("");
              }}
            >
              Xóa bộ lọc
            </Button>
          ) : (
            actor.admin && <Link href="/admin">Quản lý chứng chỉ</Link>
          )}
        </section>
      )}
    </div>
  );
}
