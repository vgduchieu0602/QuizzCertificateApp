"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { usePagination } from "../pagination";
import { LogoPicker } from "./logo-picker";
import { CertificateLogo } from "../certificate/logo";
import { useWorkspace } from "../workspace";
import { documentOf, importBank } from "../../contracts/document";

import {
  ArrowLeft,
  Download,
  FileUp,
  Plus,
  Pencil,
  Trash2,
  Check,
  Search,
  X,
} from "lucide-react";

import {
  type Bank,
  type Course,
  type Edition,
  type Question,
  keywordRanges,
  type Keyword,
} from "../../modules/domain";
import { parseBank } from "../../contracts/input";
import { message, request } from "../client";

const example: Question = {
  n: 1,
  stem: "Số nào chia hết cho 3?",
  keywords: ["chia hết cho 3"],
  answer: ["B"],
  options: [
    { k: "A", text: "10", explanation: "10 chia 3 dư 1.", keywords: ["10"] },
    { k: "B", text: "12", explanation: "12 = 3 × 4.", keywords: ["12"] },
    { k: "C", text: "14", explanation: "", keywords: ["14"] },
  ],
  explanation: "",
  note: "",
  refs: [],
  votes: [],
};
const blank = (): Edition => ({
  id: "",
  version: 0,
  provider: "",
  code: "",
  title: "",
  questions: [],
});
function download(bank: Edition, sample: boolean) {
  const { version, highWater, ...content } = bank;
  const data = sample
    ? {
        ...content,
        id: bank.id || "math-demo",
        title: bank.title || "Toán cơ bản",
        questions: [example],
      }
    : content;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(documentOf(data), null, 2)], {
      type: "application/json",
    }),
  );
  link.download = sample ? data.id + "-mau.json" : data.id + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function Editor({
  initial,
  close,
  commit,
  busy,
}: {
  initial: Question;
  close: () => void;
  commit: (q: Question) => void;
  busy: boolean;
}) {
  const [q, edit] = useState(initial);
  function save() {
    if (!q.answer.length) {
      alert("Hãy đánh dấu ít nhất một đáp án đúng.");
      return;
    }
    let removed = 0;
    function keep(text: string, words?: Keyword[]) {
      return words?.filter((w) => {
        if (keywordRanges(text, [w]).length) return true;
        removed++;
        return false;
      });
    }
    const revised = {
      ...q,
      keywords: keep(q.stem, q.keywords),
      options: q.options.map((o) => ({
        ...o,
        keywords: keep(o.text, o.keywords),
      })),
    };
    if (
      removed &&
      !confirm(
        "Nội dung đã thay đổi. Bỏ " +
          removed +
          " từ khóa không còn khớp và lưu câu hỏi?",
      )
    )
      return;
    commit(revised);
  }
  const update = (i: number, key: "text" | "explanation", value: string) =>
    edit({
      ...q,
      options: q.options.map((o, j) => (j === i ? { ...o, [key]: value } : o)),
    });
  return (
    <section className="stack edit">
      <div className="line spread">
        <h2>Câu #{q.number ?? q.n}</h2>
        <button onClick={close}>Hủy</button>
      </div>
      <label>
        Nội dung câu hỏi
        <textarea
          value={q.stem}
          rows={4}
          onChange={(e) => edit({ ...q, stem: e.target.value })}
        />
      </label>
      <small>
        Tích vào tất cả đáp án đúng. Từ khóa do bạn khai báo trong JSON. Khi sửa
        nội dung, giữ lại cụm từ khóa hoặc cập nhật qua tệp JSON.
      </small>
      {q.options.map((o, i) => (
        <div key={o.k} className="tile stack">
          <div className="line">
            <b>{o.k}</b>
            <label className="line grow">
              <input
                type="checkbox"
                checked={q.answer.includes(o.k)}
                onChange={(e) =>
                  edit({
                    ...q,
                    answer: e.target.checked
                      ? [...q.answer, o.k]
                      : q.answer.filter((x) => x !== o.k),
                  })
                }
              />
              Đáp án đúng
            </label>
            <button
              title="Bỏ phương án"
              disabled={q.options.length <= 2}
              onClick={() =>
                edit({
                  ...q,
                  options: q.options.filter((p) => p.k !== o.k),
                  answer: q.answer.filter((k) => k !== o.k),
                  votes: q.votes?.filter((v) => !v.ans.includes(o.k)),
                })
              }
            >
              <X />
            </button>
          </div>
          <textarea
            aria-label={"Phương án " + o.k}
            value={o.text}
            placeholder="Nội dung phương án"
            onChange={(e) => update(i, "text", e.target.value)}
          />
          <textarea
            aria-label={"Giải thích " + o.k}
            placeholder="Tại sao đúng hoặc sai?"
            value={o.explanation ?? ""}
            onChange={(e) => update(i, "explanation", e.target.value)}
          />
        </div>
      ))}
      <button
        className="soft"
        disabled={q.options.length === 26}
        onClick={() => {
          const k = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find(
            (k) => !q.options.some((o) => o.k === k),
          )!;
          edit({ ...q, options: [...q.options, { k, text: "" }] });
        }}
      >
        <Plus />
        Thêm phương án
      </button>
      <label>
        Giải thích chung
        <textarea
          value={q.explanation ?? ""}
          onChange={(e) => edit({ ...q, explanation: e.target.value })}
        />
      </label>
      <label>
        Lưu ý trong đề
        <input
          value={q.note ?? ""}
          onChange={(e) => edit({ ...q, note: e.target.value })}
        />
      </label>
      <button className="primary" disabled={busy} onClick={save}>
        Lưu câu hỏi
      </button>
    </section>
  );
}
export function AdminScreen() {
  const { courses, refresh } = useWorkspace();
  const path = usePathname();
  return <Admin key={path} courses={courses} refresh={refresh} />;
}
function Admin({
  courses,
  refresh,
}: {
  courses: Course[];
  refresh: () => Promise<void>;
}) {
  const [bank, setBank] = useState<Edition>(),
    [selected, edit] = useState<Question>(),
    [preview, show] = useState<Bank>();
  const [feedback, tell] = useState(""),
    [busy, lock] = useState(false),
    [query, search] = useState("");
  const router = useRouter(),
    path = usePathname(),
    { certificateId } = useParams<{ certificateId?: string }>();
  const { pageSize } = useWorkspace();
  const [roles, setRoles] = useState("");
  useEffect(() => {
    if (path.endsWith("/new")) open(blank());
    else if (certificateId)
      void work(async () =>
        open((await request({ op: "admin", id: certificateId })).edition),
      );
  }, [path, certificateId]);
  function open(value?: Edition) {
    setBank(value);
    show(undefined);
    edit(undefined);
    if (!value?.version || value.id !== bank?.id) search("");
    tell("");
    window.scrollTo(0, 0);
  }
  async function work(task: () => Promise<void>) {
    if (busy) return;
    lock(true);
    tell("");
    try {
      await task();
    } catch (e) {
      tell(message(e));
    } finally {
      lock(false);
    }
  }
  function store(raw: Bank) {
    return work(async () => {
      const data = parseBank(raw);
      if (new Blob([JSON.stringify(data)]).size > 3950000)
        throw Error("Bộ đề quá lớn, giới hạn 3,95 MB.");
      const version = bank?.version ?? 0;
      await request({ op: "publish", bank: data, version });
      const next = "/admin/certificates/" + data.id;
      if (next !== path) router.push(next);
      else open((await request({ op: "admin", id: data.id })).edition);
      tell("Đã lưu · " + data.questions.length + " câu hỏi.");
      await refresh();
    });
  }
  function loadFile(file: File) {
    return work(async () => {
      if (file.size > 4000000) throw Error("Tệp vượt giới hạn 4 MB.");
      let data;
      try {
        data = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
      } catch {
        throw Error("Tệp JSON sai cú pháp. Kiểm tra dấu ngoặc và dấu phẩy.");
      }
      const incoming = importBank(data);
      if (!incoming.questions.length) throw Error("Tệp chưa có câu hỏi.");
      if (bank?.version && incoming.id !== bank.id)
        throw Error(
          "Mã chứng chỉ trong tệp khác " +
            bank.id +
            ". Hãy chọn đúng tệp hoặc tạo chứng chỉ mới.",
        );
      if (
        bank?.version &&
        bank.isPublished !== false &&
        incoming.isPublished === false
      )
        throw Error(
          "Chứng chỉ đã phát hành. Hãy đặt isPublished thành true trong tệp.",
        );
      show({ ...incoming, logo: incoming.logo || bank?.logo || "" });
    });
  }
  const upload = (
    <label className="button soft">
      <FileUp />
      Nhập JSON
      <input
        type="file"
        hidden
        disabled={busy}
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) loadFile(f);
          e.currentTarget.value = "";
        }}
      />
    </label>
  );
  const sample = (
    <button onClick={() => download(bank ?? blank(), true)}>
      <Download />
      Tải JSON mẫu
    </button>
  );
  const matches =
    bank?.questions.filter(
      (q) =>
        !query ||
        String(q.number ?? q.n) === query.replace("#", "") ||
        q.stem.toLowerCase().includes(query.toLowerCase()),
    ) ?? [];
  const questions = usePagination(matches, query);
  const importing = usePagination(preview?.questions ?? []);
  const [catalogQuery, setCatalogQuery] = useState("");
  const catalog = usePagination(
    courses.filter((c) =>
      [c.title, c.id, c.provider, c.code]
        .join(" ")
        .toLowerCase()
        .includes(catalogQuery.trim().toLowerCase()),
    ),
    catalogQuery,
  );
  return (
    <section className="card stack manager" data-paged>
      {feedback && (
        <div className="feedback line spread" role="status">
          {feedback}
          <button onClick={() => tell("")}>
            <X />
          </button>
        </div>
      )}
      {preview ? (
        <>
          <h2 className="line">
            <CertificateLogo logo={preview.logo} />
            Xem trước · {preview.title}
          </h2>
          <p>
            {preview.questions.filter((q) => q.explanation).length} lời giải
            chung ·{" "}
            {
              preview.questions.filter(
                (q) =>
                  q.keywords?.length ||
                  q.options.some((o) => o.keywords?.length),
              ).length
            }{" "}
            câu có từ khóa
          </p>
          <p>
            {preview.isPublished === false ? "Bản nháp" : "Phát hành"} ·{" "}
            {preview.id} · {preview.questions.length} câu ·{" "}
            {preview.questions.filter((q) => q.answer.length > 1).length} câu
            chọn nhiều
          </p>
          {bank?.version ? (
            <p>
              Thay bộ {bank.id} đang có {bank.questions.length} câu bằng danh
              sách mới. Các phiên đã bắt đầu vẫn giữ đề cũ. Không dùng lại mã
              câu cũ cho nội dung khác.
            </p>
          ) : (
            <p>Tạo chứng chỉ mới với dữ liệu trong tệp.</p>
          )}
          <div className="line wrap">
            <button
              className="primary"
              disabled={busy}
              onClick={() => store(preview)}
            >
              <Check />
              Xác nhận nhập
            </button>
            <button onClick={() => show(undefined)}>Hủy</button>
          </div>
          {importing.rows.map((q) => (
            <details key={q.n}>
              <summary>
                #{q.number ?? q.n} · {q.stem}
              </summary>
              {q.options.map((o) => (
                <p key={o.k}>
                  {q.answer.includes(o.k) ? "✓ " : ""}
                  {o.k}. {o.text}{" "}
                  {o.explanation && <small>{o.explanation}</small>}
                </p>
              ))}
            </details>
          ))}
          {importing.controls}
        </>
      ) : !bank && certificateId ? (
        <p>{busy ? "Đang tải bộ đề…" : "Không tìm thấy chứng chỉ."}</p>
      ) : !bank ? (
        <>
          <div className="line wrap admin-heading">
            <h1 className="grow">Quản lý chứng chỉ</h1>
            <Link className="button" href="/admin/users">
              Thành viên
            </Link>
            {sample}
            {upload}
            <button
              className="primary"
              onClick={() => router.push("/admin/certificates/new")}
            >
              <Plus />
              Tạo chứng chỉ
            </button>
          </div>
          <form
            className="line wrap page-settings"
            onSubmit={(e) => {
              e.preventDefault();
              const size = Number(
                new FormData(e.currentTarget).get("pageSize"),
              );
              void work(async () => {
                await request({ op: "pageSize", pageSize: size });
                await refresh();
                tell("Đã lưu · " + size + " mục mỗi trang.");
              });
            }}
          >
            <label className="line wrap">
              Số mục mỗi trang
              <input
                key={pageSize}
                type="number"
                name="pageSize"
                defaultValue={pageSize}
                min={1}
                max={100}
                required
              />
            </label>
            <button className="soft" disabled={busy}>
              Lưu phân trang
            </button>
            <small>Áp dụng cho tất cả người dùng · 1–100 mục</small>
          </form>
          <label className="search line">
            <Search />
            <input
              type="search"
              placeholder="Tìm chứng chỉ theo tên hoặc mã"
              aria-label="Tìm chứng chỉ"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
            />
          </label>
          {!catalog.rows.length && <p>Không tìm thấy chứng chỉ.</p>}
          {catalog.rows.map((c) => (
            <button
              className="line tile admin-course"
              disabled={busy}
              key={c.id}
              onClick={() => router.push("/admin/certificates/" + c.id)}
            >
              <CertificateLogo logo={c.logo} />
              <span className="grow">
                {c.title}
                <small>
                  {c.id} · {c.ids.length} câu ·{" "}
                  {c.isPublished === false
                    ? "Bản nháp"
                    : c.ids.length
                      ? "Đang mở"
                      : "Chưa có câu hỏi"}
                </small>
              </span>
              <span className="line">
                <Pencil />
                Quản lý
              </span>
            </button>
          ))}
          {catalog.controls}
        </>
      ) : selected ? (
        <Editor
          initial={selected}
          busy={busy}
          close={() => edit(undefined)}
          commit={(q) => {
            const list = bank.questions.some((o) => o.n === q.n)
              ? bank.questions.map((o) => (o.n === q.n ? q : o))
              : [...bank.questions, q];
            store({ ...bank, questions: list });
          }}
        />
      ) : (
        <>
          <div className="line wrap">
            <button onClick={() => router.push("/admin/certificates")}>
              <ArrowLeft />
              Danh sách
            </button>
            <h2 className="grow">
              {bank.version ? bank.title : "Tạo chứng chỉ mới"}
            </h2>
          </div>
          {!bank.version ? (
            <form
              className="stack edit"
              onSubmit={(e) => {
                e.preventDefault();
                store({
                  ...bank,
                  roles: roles
                    .split(",")
                    .map((r) => r.trim())
                    .filter(Boolean),
                });
              }}
            >
              {(
                [
                  [
                    "title",
                    "Tên chứng chỉ",
                    "AWS Certified Solutions Architect – Associate",
                  ],
                  ["id", "Mã định danh duy nhất", "SAAC03"],
                  ["code", "Mã hiển thị", "SAA-C03"],
                  ["provider", "Nhà cung cấp", "Amazon"],
                  ["category", "Danh mục", "Cloud Computing"],
                ] as const
              ).map(([key, label, placeholder]) => (
                <label key={key}>
                  {label}
                  <input
                    required={key === "title" || key === "id"}
                    placeholder={placeholder}
                    value={bank[key] ?? ""}
                    onChange={(e) =>
                      setBank({ ...bank, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
              <LogoPicker
                logo={bank.logo}
                busy={busy}
                onReading={lock}
                onChange={(logo) => setBank((b) => b && { ...b, logo })}
              />
              <label>
                Vai trò, cách nhau bằng dấu phẩy
                <input
                  value={roles}
                  onChange={(e) => setRoles(e.target.value)}
                />
              </label>
              <small>
                Chứng chỉ trống chỉ hiển thị cho quản trị viên. Sau khi tạo, tải
                mẫu JSON đã điền sẵn thông tin chứng chỉ hoặc thêm từng câu.
              </small>
              <button className="primary" disabled={busy}>
                Tạo chứng chỉ
              </button>
            </form>
          ) : (
            <>
              <div className="line wrap">
                {sample}
                {path.endsWith("/import") ? (
                  upload
                ) : (
                  <Link className="button soft" href={path + "/import"}>
                    Nhập JSON
                  </Link>
                )}
                <button onClick={() => download(bank, false)}>
                  <Download />
                  Xuất bộ đề
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    edit({
                      n:
                        Math.max(
                          bank.highWater ?? 0,
                          ...bank.questions.map((q) => q.n),
                        ) + 1,
                      number:
                        Math.max(
                          0,
                          ...bank.questions.map((q) => q.number ?? q.n),
                        ) + 1,
                      uid: crypto.randomUUID(),
                      stem: "",
                      answer: [],
                      options: ["A", "B", "C", "D"].map((k) => ({
                        k,
                        text: "",
                      })),
                    });
                    tell("");
                  }}
                >
                  <Plus />
                  Thêm câu
                </button>
              </div>
              {path.endsWith("/import") ? (
                <p>
                  Chọn Nhập JSON. Mã trong tệp phải là {bank.id}. Bạn có thể xem
                  nội dung trước khi phát hành.
                </p>
              ) : null}
              {bank.isPublished === false && (
                <button
                  className="soft"
                  disabled={busy}
                  onClick={() => store({ ...bank, isPublished: true })}
                >
                  Phát hành
                </button>
              )}
              {!path.endsWith("/import") && (
                <LogoPicker
                  key={bank.version}
                  editing
                  logo={bank.logo}
                  busy={busy}
                  onChange={(logo) => store({ ...bank, logo })}
                />
              )}

              <label className="search line">
                <Search />
                <input
                  placeholder="Tìm theo mã hoặc nội dung"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <small>
                {matches.length} câu · Phiên bản {bank.version}
              </small>
              {questions.rows.map((q) => (
                <div className="line tile" key={q.n}>
                  <span className="grow clamp">
                    #{q.number ?? q.n} · {q.stem}
                  </span>
                  <button
                    aria-label={"Sửa câu " + (q.number ?? q.n)}
                    disabled={busy}
                    onClick={() => {
                      edit(q);
                      tell("");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="negative"
                    aria-label={"Xóa câu " + (q.number ?? q.n)}
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          "Xóa câu #" +
                            (q.number ?? q.n) +
                            " khỏi bộ đề cho các phiên mới?",
                        )
                      )
                        store({
                          ...bank,
                          questions: bank.questions.filter((o) => o.n !== q.n),
                        });
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              {questions.controls}
            </>
          )}
        </>
      )}
    </section>
  );
}
