import { useState } from "react";
import { usePagination } from "../pagination";
import { CertificateLogo } from "./logo";
import { useWorkspace } from "../workspace";
import { message, request } from "../client";
import {
  BookOpen,
  Bookmark,
  ChevronRight,
  Clock3,
  Zap,
  Dices,
  FileStack,
  History,
  ListOrdered,
  PenLine,
  Play,
  Target,
  XCircle,
  ArrowRight,
  ListChecks,
  Trash2,
} from "lucide-react";
import {
  filtered,
  feedbackLabels,
  modes,
  totals,
  type Settings,
  type Feedback,
  type Course,
  type Mode,
  type Run,
} from "../../modules/domain";
const symbols = {
  all: FileStack,
  random: Dices,
  range: ListOrdered,
  todo: Clock3,
  wrong: XCircle,
  marked: Bookmark,
};
type Props = {
  course: Course;
  start: (s: Settings) => void;
  resume: (r: Run, n?: number) => void;
};
export function Home({ course: c, start, resume }: Props) {
  const ids = c.ids,
    s = c.study,
    total = ids.length;
  const [mode, pick] = useState<Mode>("all"),
    [feedback, setFeedback] = useState<Feedback>("immediate"),
    [qty, setQty] = useState(String(Math.min(20, total))),
    [from, setFrom] = useState("1"),
    [to, setTo] = useState(String(total)),
    [shuffle, mix] = useState(false);
  const done = total - filtered(ids, s, "todo").length,
    wrong = filtered(ids, s, "wrong").length,
    correct = done - wrong;
  const percent = total ? (100 * done) / total : 0;
  const session = s.runs[0];
  const choices = filtered(ids, s, mode).length;
  const active = session && !session.ended;
  return (
    <>
      <section className="hero line">
        <CertificateLogo logo={c.logo} />
        <div className="grow">
          <div className="meta line">
            {[c.provider, c.code].filter(Boolean).join(" · ")}
          </div>
          <h1>{c.title}</h1>
          <div className="line meta">
            <BookOpen size={17} />
            {total} câu hỏi
          </div>
          {c.description && <small>{c.description}</small>}
        </div>
      </section>
      {active && (
        <section className="card line resume">
          <div className="grow">
            <b>Phiên đang học</b>
            <small>
              {modes[session.mode]} · {feedbackLabels[session.feedback]} · Câu{" "}
              {session.index + 1}/{session.order.length}
            </small>
          </div>
          <button className="soft" onClick={() => resume(session)}>
            Tiếp tục <ChevronRight />
          </button>
        </section>
      )}
      <div className="columns">
        <form
          className="card setup"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              active &&
              !confirm(
                session.feedback === "deferred"
                  ? "Nộp các câu đã xác nhận và bắt đầu phiên mới?"
                  : "Lưu phiên hiện tại vào lịch sử và bắt đầu phiên mới?",
              )
            )
              return;
            start({
              mode,
              feedback,
              count: mode === "random" ? +qty : 1,
              from: mode === "range" ? +from : 1,
              to: mode === "range" ? +to : total,
              shuffle,
            });
          }}
        >
          <h2 id="feedback-title">Khi nào bạn muốn xem đáp án?</h2>
          <div
            className="modes feedback-options"
            role="radiogroup"
            aria-labelledby="feedback-title"
          >
            {(["immediate", "deferred"] as const).map((key) => (
              <label key={key} className={"mode " + key}>
                <span className="line spread">
                  {key === "immediate" ? <Zap /> : <ListChecks />}
                  <input
                    type="radio"
                    name="feedback"
                    value={key}
                    checked={feedback === key}
                    onChange={() => setFeedback(key)}
                  />
                </span>
                <b>{feedbackLabels[key]}</b>
                <small>
                  {key === "immediate"
                    ? "Xem đúng, sai và lời giải ngay khi xác nhận."
                    : "Cắm cờ, sửa lựa chọn và xem lời giải khi nộp."}
                </small>
              </label>
            ))}
          </div>
          <h2 id="group-title">Chọn nhóm câu hỏi</h2>
          <div
            className="modes"
            role="radiogroup"
            aria-labelledby="group-title"
          >
            {(Object.keys(modes) as Mode[]).map((key) => {
              const Icon = symbols[key];
              return (
                <label key={key} className={"mode " + key}>
                  <span className="symbol">
                    <Icon />
                  </span>
                  <span className="grow">
                    <b>{modes[key]}</b>
                    <small>
                      {key === "random"
                        ? "Chọn số lượng câu"
                        : key === "range"
                          ? "Chọn từ câu đến câu"
                          : filtered(ids, s, key).length + " câu"}
                    </small>
                  </span>
                  <input
                    type="radio"
                    name="mode"
                    value={key}
                    checked={mode === key}
                    onChange={() => pick(key)}
                  />
                </label>
              );
            })}
          </div>
          {mode === "random" ? (
            <label className="line settings">
              Số câu
              <input
                aria-label="Số câu"
                type="number"
                min={1}
                max={total}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
              <small>Tối đa {total} câu</small>
            </label>
          ) : (
            <>
              {mode === "range" && (
                <div className="line settings">
                  Từ câu
                  <input
                    aria-label="Từ câu"
                    type="number"
                    min={1}
                    max={total}
                    required
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                  đến
                  <input
                    aria-label="Đến câu"
                    type="number"
                    min={+from || 1}
                    max={total}
                    required
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              )}
              <label className="line spread settings">
                Xáo trộn thứ tự câu hỏi
                <input
                  type="checkbox"
                  role="switch"
                  checked={shuffle}
                  onChange={(e) => mix(e.target.checked)}
                />
              </label>
            </>
          )}
          <button className="primary full" disabled={!choices}>
            {choices ? (
              <>
                Bắt đầu luyện tập <ArrowRight />
              </>
            ) : (
              "Chưa có câu trong nhóm này"
            )}
          </button>
        </form>
        <aside className="card stats">
          <h2>Tiến độ ôn tập</h2>
          <div className="chart">
            <div
              className="progress-ring"
              style={{
                background:
                  "conic-gradient(var(--green) " +
                  (total ? (correct * 100) / total : 0) +
                  "%,var(--red) 0 " +
                  percent +
                  "%,var(--rule) 0)",
              }}
            >
              <div>
                <strong>{Number(percent.toFixed(1))}%</strong>
                <small>Đã làm</small>
              </div>
            </div>
            <div className="grow stack">
              {[
                ["Đúng", correct],
                ["Sai", wrong],
                ["Chưa làm", total - done],
              ].map(([label, n]) => (
                <div className="line" key={label}>
                  <i />
                  <span className="grow">{label}</span>
                  <b>{n}</b>
                </div>
              ))}
            </div>
          </div>
          <div className="stack metrics">
            {[
              [
                Target,
                "Tỉ lệ đúng",
                done ? Math.round((correct * 100) / done) + "%" : "—",
              ],
              [
                Bookmark,
                "Đã đánh dấu",
                filtered(ids, s, "marked").length + " câu",
              ],
              [
                PenLine,
                "Ghi chú",
                ids.filter((n) => s.entries[n]?.note).length + " câu",
              ],
            ].map(([I, label, value]) => {
              const Icon = I as typeof Target;
              return (
                <div key={String(label)} className="line">
                  <Icon />
                  <span className="grow">{String(label)}</span>
                  <b>{String(value)}</b>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </>
  );
}

export function Records({
  course: c,
  notebook,
  resume,
}: {
  course: Course;
  notebook: boolean;
  resume: Props["resume"];
}) {
  const [query, setQuery] = useState("");
  const { refresh } = useWorkspace();
  const [deleting, setDeleting] = useState(false);
  const [error, fail] = useState("");
  const runs = c.study.runs;
  async function remove(run: Run | null) {
    const target = run
      ? "phiên " + new Date(run.started).toLocaleString("vi-VN")
      : "tất cả " +
        runs.length +
        " phiên của " +
        c.title +
        " (kể cả phiên đang làm)";
    if (
      deleting ||
      !confirm(
        "Xóa " +
          target +
          "? Tiến độ sẽ được tính lại. Sổ tay được giữ nguyên. Không thể hoàn tác.",
      )
    )
      return;
    setDeleting(true);
    fail("");
    try {
      await request({
        op: "deleteHistory",
        id: c.id,
        revision: c.study.revision,
        runId: run?.id ?? null,
      });
      await refresh();
    } catch (e) {
      fail(message(e));
    } finally {
      setDeleting(false);
    }
  }
  const rows = c.ids.filter((n) => {
    const entry = c.study.entries[n];
    return (
      entry &&
      (entry.note || entry.strokes.length || entry.marked) &&
      [c.numbers?.[n] ?? n, entry.note, ...entry.strokes.map((s) => s.quote)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const notes = usePagination(rows, query);
  const history = usePagination(runs);
  return (
    <section className="card stack" data-paged>
      <div className="line wrap spread">
        <h1>{notebook ? "Sổ tay của tôi" : "Lịch sử luyện tập"}</h1>
        {!notebook && runs.length > 0 && (
          <button
            className="negative"
            disabled={deleting}
            onClick={() => remove(null)}
          >
            <Trash2 />
            Xóa lịch sử chứng chỉ này
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="negative">
          {error}
        </p>
      )}
      {notebook ? (
        <>
          <input
            placeholder="Tìm theo ghi chú, số câu hoặc đoạn đã tô"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {!rows.length && (
            <p>
              Chưa có mục phù hợp. Tô sáng, đánh dấu hoặc viết ghi chú khi luyện
              tập để xem lại tại đây.
            </p>
          )}
          {notes.rows.map((n) => {
            const e = c.study.entries[n],
              run =
                runs.find((r) => r.order.includes(n) && r.answers[n]) ??
                runs.find((r) => r.order.includes(n));
            return (
              <div className="tile" key={n}>
                <div className="line spread">
                  <b className="line">
                    {e.marked && <Bookmark />} Câu #{c.numbers?.[n] ?? n}
                  </b>
                  {run && (
                    <button onClick={() => resume(run, run.order.indexOf(n))}>
                      Xem câu <ChevronRight />
                    </button>
                  )}
                </div>
                <p>{e.note}</p>
                <div className="line wrap">
                  {e.strokes.map((r, i) => (
                    <mark key={i}>{r.quote}</mark>
                  ))}
                </div>
              </div>
            );
          })}
          {notes.controls}
        </>
      ) : (
        <>
          {!runs.length && (
            <p>Chưa có phiên học. Chọn một chế độ luyện tập để bắt đầu.</p>
          )}
          {history.rows.map((r) => {
            const t = totals(r);
            return (
              <div className="line tile history-row" key={r.id}>
                <button
                  className="grow line"
                  disabled={deleting}
                  onClick={() => resume(r)}
                >
                  {r.ended ? <History /> : <Play />}
                  <span className="grow">
                    {modes[r.mode]} · {r.order.length} câu
                    <small>
                      {feedbackLabels[r.feedback]} ·{" "}
                      {new Date(r.started).toLocaleString("vi-VN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </small>
                    <small>
                      {r.feedback === "deferred" && !r.ended
                        ? r.order.length - t.skip + " đã làm"
                        : t.right + " đúng · " + t.wrong + " sai"}{" "}
                      · {t.skip} {r.ended ? "bỏ qua" : "chưa làm"}
                      {!!r.flags?.length && " · " + r.flags.length + " cờ"}
                    </small>
                  </span>
                  {r.ended ? "Xem lại" : "Tiếp tục"}
                  <ChevronRight />
                </button>
                <button
                  disabled={deleting}
                  className="negative"
                  aria-label={
                    "Xóa phiên " + new Date(r.started).toLocaleString("vi-VN")
                  }
                  title="Xóa phiên"
                  onClick={() => remove(r)}
                >
                  <Trash2 />
                </button>
              </div>
            );
          })}
          {history.controls}
        </>
      )}
    </section>
  );
}
