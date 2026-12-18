import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Eraser,
  Highlighter,
  Flag,
  NotebookPen,
  Undo2,
  X,
} from "lucide-react";
import {
  keywordRanges,
  feedbackLabels,
  modes,
  emptyJournal,
  totals,
  type Course,
  type Journal,
  type Keyword,
  type Run,
  type Stroke,
  type VisibleQuestion,
} from "../../modules/domain";

import { usePagination } from "../pagination";

type TextProps = {
  field: string;
  text: string;
  words?: Keyword[];
  color?: string;
  strokes: Stroke[];
  pen: boolean;
  onStroke: (s: Stroke) => void;
  remove: (s: Stroke) => void;
};
function Text({
  field,
  text,
  words,
  color,
  strokes,
  pen,
  onStroke,
  remove,
}: TextProps) {
  const area = useRef<HTMLSpanElement>(null);
  const justDrew = useRef(false);
  const ranges = keywordRanges(text, words, color);
  const marks = strokes.filter(
    (s) => s.field === field && text.slice(s.start, s.end) === s.quote,
  );
  const points = [
    ...new Set([
      0,
      text.length,
      ...[...ranges, ...marks].flatMap((r) => [r.start, r.end]),
    ]),
  ].sort((a, b) => a - b);
  function capture() {
    const selection = window.getSelection();
    if (
      !pen ||
      !selection?.rangeCount ||
      selection.isCollapsed ||
      !area.current
    )
      return;
    const range = selection.getRangeAt(0);
    if (!area.current.contains(range.commonAncestorContainer)) return;
    const before = range.cloneRange();
    before.selectNodeContents(area.current);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length;
    const quote = range.toString();
    if (!quote.trim()) return;
    justDrew.current = true;
    selection.removeAllRanges();
    onStroke({ field, start, end: start + quote.length, quote });
  }
  return (
    <span
      className="prose"
      ref={area}
      onPointerDown={() => {
        justDrew.current = false;
      }}
      onMouseUp={capture}
      onTouchEnd={() => {
        if (pen) setTimeout(capture, 100);
      }}
    >
      {points.slice(0, -1).map((start, i) => {
        const highlight = marks.find((m) => m.start <= start && m.end > start);
        const word = ranges.find((m) => m.start <= start && m.end > start);
        return (
          <span
            key={start}
            className={(highlight ? "ink " : "") + (word?.color ?? "")}
            onClick={(e) => {
              if (pen && !justDrew.current && highlight && e.detail === 1) {
                e.stopPropagation();
                remove(highlight);
              }
            }}
          >
            {text.slice(start, points[i + 1])}
          </span>
        );
      })}
    </span>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="modal card"
      aria-label={title}
      onCancel={close}
    >
      <div className="stack">
        <div className="line spread">
          <h2>{title}</h2>
          <button aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export type View = {
  runId: string;
  index: number;
  question: VisibleQuestion;
  results?: boolean;
};
type Props = {
  c: Course;
  v: View;
  run: Run;
  busy: boolean;
  back: () => void;
  go: (index: number) => void;
  answer: (sel: string[]) => void;
  finish: () => void;
  flag: () => void;
  onlyFlags: boolean;
  filterFlags: (value: boolean) => void;
  save: (entry: Journal) => Promise<boolean>;
};
export function Practice({
  c,
  v,
  run: r,
  busy,
  back,
  go,
  answer,
  finish,
  flag,
  onlyFlags,
  filterFlags,
  save,
}: Props) {
  const q = v.question,
    index = v.index,
    a = r.answers[q.n],
    t = totals(r),
    review = !!r.ended,
    deferred = r.feedback === "deferred",
    confirmed = r.pending?.[q.n],
    flags = new Set(r.flags),
    flagged = flags.has(q.n),
    done = r.order.length - t.skip;
  const entry = c.study.entries[q.n] ?? emptyJournal();
  const [pen, togglePen] = useState(false),
    [notes, toggleNotes] = useState(false),
    [submitting, setSubmitting] = useState(false),
    [draft, setDraft] = useState(entry.note),
    [selection, pick] = useState<string[]>(confirmed ?? []);
  const unchanged =
    confirmed &&
    selection.length === confirmed.length &&
    selection.every((k) => confirmed.includes(k));
  const [showMine, mine] = useState(true);
  const personal = showMine ? entry.strokes : [];
  const end = index === r.order.length - 1;
  const locked = !!a || review || busy;
  const filtered = onlyFlags && flags.size > 0;
  const numbers = r.order
    .map((id, i) => ({ id, i }))
    .filter(({ id }) => !filtered || flags.has(id));
  const page = usePagination(
    numbers,
    String(filtered),
    numbers.findIndex((item) => item.i === index),
  );
  const navigator = (
    <>
      {deferred && (!review || flags.size > 0) && (
        <div className="line flag-actions">
          {!review && (
            <button
              disabled={busy}
              aria-pressed={flagged}
              className={flagged ? "yellow" : "soft"}
              onClick={flag}
            >
              <Flag fill={flagged ? "currentColor" : "none"} />
              {flagged ? "Bỏ cờ" : "Cắm cờ"}
            </button>
          )}
          <button
            disabled={!flags.size}
            className={filtered ? "yellow" : ""}
            aria-pressed={filtered}
            onClick={() => filterFlags(!filtered)}
          >
            {filtered ? "Tất cả câu" : "Xem cờ (" + flags.size + ")"}
          </button>
        </div>
      )}
      <div className="numbers">
        {page.rows.map(({ id, i }) => {
          const answer = r.answers[id];
          const completed = !!r.pending?.[id];
          const status = answer
            ? answer.ok
              ? "Đúng"
              : "Sai"
            : completed
              ? "Đã làm"
              : review
                ? "Bỏ qua"
                : "Chưa làm";
          const label =
            "Câu " +
            (i + 1) +
            " · " +
            status +
            (flags.has(id) ? " · Có cờ" : "");
          return (
            <button
              key={id}
              disabled={busy}
              title={label}
              aria-label={label}
              aria-current={!v.results && i === index ? "step" : undefined}
              className={[
                !v.results && i === index ? "current" : "",
                answer
                  ? answer.ok
                    ? "yes"
                    : "no"
                  : completed
                    ? "completed"
                    : "",
                c.study.entries[id]?.marked && !deferred ? "flag" : "",
              ].join(" ")}
              onClick={() => go(i)}
            >
              {i + 1}
              {flags.has(id) && (
                <Flag className="question-flag" fill="currentColor" />
              )}
            </button>
          );
        })}
      </div>
      {page.controls}
    </>
  );
  const unsaved = !a && !unchanged && !!(confirmed || selection.length);
  function submit() {
    if (review || (!deferred && !t.skip)) finish();
    else setSubmitting(true);
  }
  const next = () => (end ? submit() : go(index + 1));
  function choose(k: string) {
    if (locked || pen) return;
    if (q.count === 1) pick([k]);
    else if (selection.includes(k)) pick(selection.filter((x) => x !== k));
    else if (selection.length < q.count) pick([...selection, k]);
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).closest("select") ||
        notes ||
        submitting ||
        busy ||
        v.results ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      )
        return;
      if (e.key === "Escape") {
        togglePen(false);
        return;
      }
      if (pen) return;
      if (e.key === "ArrowLeft" && index > 0) go(index - 1);
      else if (e.key === "ArrowRight" && !end) go(index + 1);
      else if (
        e.key === "Enter" &&
        !(e.target as HTMLElement).closest("button,input,textarea")
      ) {
        if (locked || unchanged) next();
        else if (selection.length === q.count) answer(selection);
      } else {
        const k = /^[1-9]$/.test(e.key)
          ? q.options[+e.key - 1]?.k
          : e.key.toUpperCase();
        if (q.options.some((o) => o.k === k)) choose(k);
        else return;
      }
      e.preventDefault();
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  });
  function update(strokes: Stroke[]) {
    if (!busy) void save({ ...entry, strokes });
  }
  function renderText(
    field: string,
    text: string,
    words?: Keyword[],
    color?: string,
  ) {
    return (
      <Text
        {...{ field, text, words, color, pen }}
        strokes={personal}
        onStroke={(s) => {
          if (
            !entry.strokes.some(
              (m) =>
                m.field === field && m.start === s.start && m.end === s.end,
            )
          )
            update([...entry.strokes, s]);
        }}
        remove={(s) => update(entry.strokes.filter((m) => m !== s))}
      />
    );
  }
  if (v.results)
    return (
      <section className="card stack results" data-paged>
        <div className="line wrap spread">
          <div>
            <small>{c.title}</small>
            <h1>Kết quả luyện tập</h1>
            <small>
              {modes[r.mode]} · {feedbackLabels[r.feedback]}
            </small>
          </div>
          <button className="soft" onClick={back}>
            <ArrowLeft /> Về trang luyện tập
          </button>
        </div>
        <div className="scores">
          <div>
            <strong className="positive">
              {t.right}/{r.order.length}
            </strong>
            Câu đúng
          </div>
          <div>
            <strong className="negative">{t.wrong}</strong>Câu sai
          </div>
          <div>
            <strong>{t.skip}</strong>Bỏ qua
          </div>
        </div>
        <h2>Xem lại từng câu</h2>
        <small>Chọn số câu để xem đáp án và lời giải.</small>
        {navigator}
      </section>
    );
  return (
    <>
      <div className="line spread quizhead">
        <button onClick={back}>
          <ArrowLeft /> {c.code || "Quay lại"}
        </button>
        <div className="quiz-position">
          <b>
            Câu {index + 1}/{r.order.length}
          </b>
          <small>
            {review
              ? "Xem lại"
              : "Đáp án " + feedbackLabels[r.feedback].toLowerCase()}
          </small>
        </div>
        <button className="soft" disabled={busy} onClick={submit}>
          {review ? "Kết quả" : deferred ? "Nộp bài" : "Kết thúc"}
        </button>
      </div>
      <progress aria-label="Số câu đã làm" value={done} max={r.order.length} />
      <div className="columns practice">
        <div>
          <section className={"card stack " + (pen ? "pen" : "")}>
            <div className="line wrap toolbar">
              <b className="grow">#{q.number ?? q.n}</b>
              {deferred && !review && (
                <button
                  aria-label={flagged ? "Bỏ cờ" : "Cắm cờ"}
                  className={"mobile-flag " + (flagged ? "yellow" : "")}
                  disabled={busy}
                  aria-pressed={flagged}
                  onClick={flag}
                >
                  <Flag fill={flagged ? "currentColor" : "none"} />
                </button>
              )}
              <button
                className={pen ? "yellow" : ""}
                aria-pressed={pen}
                onClick={() => {
                  mine(true);
                  togglePen(!pen);
                }}
              >
                <Highlighter />
                Tô sáng
              </button>
              <button
                onClick={() => {
                  setDraft(entry.note);
                  toggleNotes(true);
                }}
                className={entry.note ? "soft" : ""}
              >
                <NotebookPen />
                Ghi chú
              </button>
              <button
                aria-pressed={entry.marked}
                aria-label="Đánh dấu"
                title="Đánh dấu để ôn lại"
                className={entry.marked ? "yellow" : ""}
                disabled={busy}
                onClick={() => save({ ...entry, marked: !entry.marked })}
              >
                <Bookmark fill={entry.marked ? "currentColor" : "none"} />
              </button>
            </div>
            {pen && (
              <div className="line wrap penbar">
                <span className="grow">
                  Kéo chọn chữ để tô. Chạm phần đã tô để xóa.
                </span>
                <button
                  title="Hoàn tác nét cuối"
                  disabled={!entry.strokes.length || busy}
                  onClick={() => update(entry.strokes.slice(0, -1))}
                >
                  <Undo2 />
                </button>
                <button
                  title="Xóa tất cả nét tô của câu"
                  disabled={!entry.strokes.length || busy}
                  onClick={() => {
                    if (confirm("Xóa phần tô cá nhân của câu này?")) update([]);
                  }}
                >
                  <Eraser />
                </button>
                <button onClick={() => togglePen(false)}>Xong</button>
              </div>
            )}
            {q.images?.map(
              (src) =>
                /^https:\/\//.test(src) && (
                  <img
                    key={src}
                    style={{ maxWidth: "100%" }}
                    src={src}
                    referrerPolicy="no-referrer"
                    alt="Hình minh họa đề"
                  />
                ),
            )}
            {q.note && <small>{q.note}</small>}
            <div className="stem">
              {renderText("stem", q.stem, q.solution?.keywords)}
            </div>
            <div className="line spread">
              <small>Chọn {q.count} đáp án</small>
              {entry.strokes.length > 0 && !pen && (
                <button className="link" onClick={() => mine(!showMine)}>
                  {showMine ? "Ẩn" : "Hiện"} nét tô của tôi
                </button>
              )}
            </div>
            {confirmed && (
              <small className="line positive" role="status">
                <Check />
                {unchanged
                  ? "Đã làm · Bạn có thể đổi đáp án trước khi nộp."
                  : "Xác nhận lại để lưu thay đổi."}
              </small>
            )}
            {review && !a && q.solution && (
              <div className="verdict skipped">
                Đã bỏ qua · Đáp án {q.solution.answer.join(", ")}
              </div>
            )}
            {a && (
              <div role="status" className={"verdict " + (a.ok ? "yes" : "no")}>
                {a.ok
                  ? "Chính xác!"
                  : "Chưa đúng · Đáp án " + q.solution?.answer.join(", ")}
              </div>
            )}
            {q.options.map((o, i) => {
              const right = q.solution?.answer.includes(o.k);
              const chosen = (a?.sel ?? selection).includes(o.k);
              const solution = q.solution?.options[i];
              return (
                <div
                  key={o.k}
                  className={
                    "option line " +
                    (q.solution
                      ? right
                        ? "yes"
                        : chosen
                          ? "no"
                          : ""
                      : chosen
                        ? "picked"
                        : "")
                  }
                  onClick={() => choose(o.k)}
                >
                  <button
                    disabled={locked || pen}
                    aria-pressed={chosen}
                    aria-label={"Đáp án " + o.k}
                  >
                    {o.k}
                  </button>
                  <div className="grow">
                    {renderText(
                      o.k,
                      o.text,
                      solution?.keywords,
                      right ? "correct" : "incorrect",
                    )}
                    {q.solution && (
                      <small className={right ? "positive" : "negative"}>
                        {right ? "✓ Đúng" : "✕ Sai"}
                        {chosen ? " · Bạn đã chọn" : ""}
                      </small>
                    )}
                    {solution?.explanation && <p>{solution.explanation}</p>}
                  </div>
                </div>
              );
            })}
            {q.solution && (
              <section className="reason stack">
                <h2>Giải thích</h2>
                <p>
                  {q.solution.explanation ||
                    "Chưa có lời giải chung cho câu này."}
                </p>
                {q.solution.refs?.map((ref, i) => (
                  <small key={i}>{ref}</small>
                ))}
                {!!q.solution.votes?.length && (
                  <small>
                    Bình chọn ·{" "}
                    {q.solution.votes
                      .map((v) => v.ans.join(", ") + " (" + v.pct + "%)")
                      .join(" · ")}
                  </small>
                )}
              </section>
            )}
          </section>
          <div className="card line bottom">
            <button
              disabled={index === 0 || busy}
              onClick={() => go(index - 1)}
            >
              <ArrowLeft />
              Trước
            </button>
            <span className="grow" />
            {!a && !review && !unchanged ? (
              <>
                {confirmed ? (
                  <button disabled={busy} onClick={() => pick(confirmed)}>
                    Hủy sửa
                  </button>
                ) : (
                  <button disabled={busy} onClick={next}>
                    Bỏ qua
                  </button>
                )}
                <button
                  disabled={busy || selection.length !== q.count}
                  className="primary"
                  onClick={() => answer(selection)}
                >
                  Xác nhận
                  {q.count > 1 ? " " + selection.length + "/" + q.count : ""}
                </button>
              </>
            ) : (
              <button disabled={busy} className="primary" onClick={next}>
                {end
                  ? deferred && !review
                    ? "Nộp bài"
                    : "Kết quả"
                  : "Câu tiếp"}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
        <aside className="card stack navigator" data-paged>
          <h2>Danh sách câu hỏi</h2>
          <div className="line spread" aria-live="polite">
            {deferred && !review ? (
              <b>{done} đã làm</b>
            ) : (
              <>
                <span className="positive">{t.right} đúng</span>
                <span className="negative">{t.wrong} sai</span>
              </>
            )}
            <span>
              {t.skip} {review ? "bỏ qua" : "còn lại"}
            </span>
          </div>
          {navigator}
          {entry.note && (
            <div className="note">
              <b>Ghi chú của tôi</b>
              <p>{entry.note}</p>
            </div>
          )}
        </aside>
      </div>
      {submitting && (
        <Modal
          title={deferred ? "Nộp bài luyện tập?" : "Kết thúc phiên học?"}
          close={() => setSubmitting(false)}
        >
          <p>
            Bạn đã xác nhận{" "}
            <b>
              {done}/{r.order.length} câu
            </b>
            .{" "}
            {deferred &&
              "Sau khi nộp, bạn có thể xem lời giải nhưng không thể sửa bài."}
          </p>
          <progress
            aria-label="Số câu đã xác nhận"
            value={done}
            max={r.order.length}
          />
          {(t.skip > 0 || flags.size > 0 || unsaved) && (
            <div className="submission-details">
              {unsaved && (
                <p>
                  Thay đổi chưa xác nhận ở câu {index + 1} sẽ không được lưu.
                </p>
              )}
              {t.skip > 0 && (
                <p>{t.skip} câu chưa xác nhận sẽ được tính là bỏ qua.</p>
              )}
              {flags.size > 0 && (
                <p className="line">
                  <Flag />
                  {flags.size} câu đã cắm cờ.
                </p>
              )}
            </div>
          )}
          <div className="line wrap spread">
            <button onClick={() => setSubmitting(false)}>Quay lại</button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                setSubmitting(false);
                finish();
              }}
            >
              {deferred ? "Xác nhận nộp bài" : "Xem kết quả"}
            </button>
          </div>
        </Modal>
      )}
      {notes && (
        <Modal
          title={"Ghi chú riêng · #" + (q.number ?? q.n)}
          close={() => toggleNotes(false)}
        >
          <textarea
            autoFocus
            rows={7}
            value={draft}
            placeholder="Viết điều bạn muốn nhớ…"
            maxLength={10000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="line spread">
            <button disabled={busy} onClick={() => toggleNotes(false)}>
              Hủy
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await save({ ...entry, note: draft.trim() }))
                  toggleNotes(false);
              }}
            >
              <Check />
              {entry.note && !draft.trim() ? "Xóa ghi chú" : "Lưu ghi chú"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
