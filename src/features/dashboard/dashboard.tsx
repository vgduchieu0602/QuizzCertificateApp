"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  GraduationCap,
  BriefcaseBusiness,
  Building2,
  X,
  BookOpenText,
} from "lucide-react";
import { Button, buttonVariants } from "../../components/ui/button";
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
    <div className="dashboard">
      <h1>Tìm bộ đề cho chứng chỉ của bạn</h1>
      <div className="line spread wrap heading">
        <div>
          <h2>Danh sách chứng chỉ</h2>
          <small>{visible.length} chứng chỉ</small>
        </div>
        <div className="line search">
          <Search />
          <input
            aria-label="Tìm chứng chỉ"
            placeholder="Bạn muốn tìm chứng chỉ nào?"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {query && (
            <button aria-label="Xóa tìm kiếm" onClick={() => search("")}>
              <X />
            </button>
          )}
        </div>
      </div>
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
      <div className="catalog-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {visible.map((c) => {
          const done = c.ids.filter(
            (n) => c.study.last[n] !== undefined,
          ).length;
          return (
            <article key={c.id} className="card flex flex-col">
              <div className="line course-title">
                {c.logo &&
                (/^[\w.-]+$/.test(c.logo) ||
                  /^data:image\/(?:png|jpeg|webp);base64,[\w+/=]+$/.test(
                    c.logo,
                  )) ? (
                  <img
                    width={62}
                    height={68}
                    src={
                      c.logo.startsWith("data:")
                        ? c.logo
                        : "/images/certificates/" + c.logo
                    }
                    alt=""
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                ) : (
                  <GraduationCap />
                )}
                <div>
                  <small>
                    {[c.provider, c.code].filter(Boolean).join(" · ")}
                  </small>
                  <h3>{c.title}</h3>
                </div>
              </div>
              <div className="grow" />
              <div className="line spread">
                <b className="line">
                  <BookOpenText />
                  {c.ids.length} câu hỏi
                </b>
                <small>
                  Đã làm {Number(((done / c.ids.length) * 100).toFixed(1))}%
                </small>
              </div>
              <progress value={done} max={c.ids.length} aria-label="Tiến độ" />
              <Link className={buttonVariants()} href={"/certificates/" + c.id}>
                {done ? "Tiếp tục ôn luyện" : "Bắt đầu ôn luyện"}
                <ArrowRight />
              </Link>
            </article>
          );
        })}
      </div>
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
