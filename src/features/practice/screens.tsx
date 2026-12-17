"use client";
import { useParams, useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { useWorkspace } from "../workspace";
import { Home, Records } from "../certificate/home";
import { request, message } from "../client";
import { Practice, type View } from "./practice";
import type { Command } from "../../contracts/commands";
import type { Course, Study, Run } from "../../modules/domain";

function useOpen() {
  const router = useRouter(),
    { refresh } = useWorkspace();
  const [error, fail] = useState("");
  const lock = useRef(false);
  async function open(c: Course, r: Run, index = r.index) {
    if (lock.current) return;
    lock.current = true;
    try {
      if (index !== r.index && !r.ended) {
        await request({
          op: "move",
          id: c.id,
          revision: c.study.revision,
          index,
          runId: r.id,
        });
        await refresh();
      }
      router.push("/practice/" + r.id + (r.ended ? "?index=" + index : ""));
    } catch (e) {
      fail(message(e));
      lock.current = false;
    }
  }
  return { router, open, error, fail, lock, refresh };
}
export function Setup() {
  const { certificateId } = useParams<{ certificateId: string }>();
  const { courses } = useWorkspace(),
    c = courses.find((b) => b.id === certificateId);
  const { router, open, error, fail, lock, refresh } = useOpen();
  return (
    <>
      <Link className="back" href="/dashboard">
        <ArrowLeft />
        Danh sách chứng chỉ
      </Link>
      {error && (
        <p role="alert" className="negative">
          {error}
        </p>
      )}
      {c && c.ids.length ? (
        <Home
          key={c.id + "-" + c.version}
          course={c}
          resume={(r) => open(c, r)}
          start={async (settings) => {
            if (lock.current) return;
            lock.current = true;
            try {
              const data = await request({
                op: "start",
                id: c.id,
                revision: c.study.revision,
                settings,
              });
              await refresh();
              router.push("/practice/" + data.study!.runs[0].id);
            } catch (e) {
              fail(message(e));
              lock.current = false;
            }
          }}
        />
      ) : (
        <p>Chưa có bộ đề phù hợp.</p>
      )}
    </>
  );
}
export function Library() {
  const { courses } = useWorkspace(),
    { open, error } = useOpen();
  const [id, set] = useState(""),
    path = usePathname();
  const items = courses.filter((b) => b.ids.length || b.study.runs.length);
  const c = items.find((b) => b.id === id) ?? items[0];
  if (!c) return <p>Chưa có chứng chỉ.</p>;
  return (
    <>
      {error && <p>{error}</p>}
      <select
        className="courseSelect"
        aria-label="Chứng chỉ"
        value={c.id}
        onChange={(e) => set(e.target.value)}
      >
        {items.map((a) => (
          <option key={a.id} value={a.id}>
            {a.title}
          </option>
        ))}
      </select>
      <Records
        key={path + c.id}
        course={c}
        notebook={path === "/notebook"}
        resume={(r, i) => open(c, r, i)}
      />
    </>
  );
}
export function Session() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { courses } = useWorkspace();
  const c = courses.find((b) => b.study.runs.some((r) => r.id === sessionId));
  return c ? (
    <Active key={sessionId} course={c} sessionId={sessionId} />
  ) : (
    <p>Không tìm thấy phiên học. Hãy mở lại từ Lịch sử.</p>
  );
}
function Active({ course, sessionId }: { course: Course; sessionId: string }) {
  const router = useRouter(),
    results = usePathname().endsWith("/result");
  const [state, set] = useState<{ study: Study; v: View }>(),
    [onlyFlags, filterFlags] = useState(false),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const running = useRef(false);
  const id = course.id,
    runId = sessionId,
    initial = course.study.runs.find((r) => r.id === sessionId)!;
  useEffect(() => {
    let alive = true;
    const requested = Number(
      new URLSearchParams(location.search).get("index") ?? initial.index,
    );
    const index =
      initial.ended && initial.order[requested] ? requested : initial.index;
    request({ op: "show", id, runId, index })
      .then(({ study, question }) => {
        if (alive)
          set({ study: study!, v: { question: question!, runId, index } });
      })
      .catch((e) => {
        if (alive) fail(message(e));
      });
    return () => {
      alive = false;
    };
  }, [id, runId, initial.index, initial.ended]);
  async function act(command: Command) {
    if (running.current) return false;
    running.current = true;
    lock(true);
    fail("");
    try {
      const { study, question } = await request(command);
      const answered =
        command.op === "answer"
          ? study?.runs.find((r) => r.id === runId)
          : undefined;
      set((prev) => ({
        study: study!,
        v:
          question && "index" in command
            ? { runId, index: answered?.index ?? command.index, question }
            : prev!.v,
      }));
      if (command.op === "finish")
        router.push("/practice/" + runId + "/result");
      if (
        command.op === "move" ||
        command.op === "show" ||
        answered?.mode === "continuous"
      )
        window.scrollTo(0, 0);
      if (answered && answered.mode !== "continuous")
        requestAnimationFrame(() =>
          document
            .querySelector(".verdict")
            ?.scrollIntoView({ block: "nearest" }),
        );
      return true;
    } catch (e) {
      fail(message(e));
      return false;
    } finally {
      lock(false);
      running.current = false;
    }
  }
  if (!state) return <p>{error || "Đang mở câu hỏi…"}</p>;
  const { study, v } = state,
    run = study.runs.find((r) => r.id === sessionId)!,
    cursor = { id, runId, index: v.index, revision: study.revision };
  return (
    <>
      {error && (
        <div className="toast line" role="alert">
          {error}
          <button onClick={() => fail("")}>
            <X />
          </button>
        </div>
      )}
      <Practice
        key={runId + "-" + v.index}
        c={{ ...course, study }}
        run={run}
        v={{ ...v, results: results && !!run.ended }}
        busy={busy}
        onlyFlags={onlyFlags}
        filterFlags={filterFlags}
        flag={() => act({ op: "flag", ...cursor })}
        back={() => router.push("/certificates/" + id)}
        go={(index) => {
          if (results) router.push("/practice/" + runId + "?index=" + index);
          else
            void act(
              run.ended
                ? { op: "show", id, runId, index }
                : { op: "move", ...cursor, index },
            );
        }}
        answer={(sel) => act({ op: "answer", ...cursor, sel })}
        finish={(hasUnsavedSelection) => {
          if (run.ended) router.push("/practice/" + runId + "/result");
          else if (
            run.mode === "continuous"
              ? confirm(
                  (hasUnsavedSelection
                    ? "Thay đổi chưa xác nhận ở câu này sẽ không được lưu.\n"
                    : "") +
                    "Nộp bài? Đã xác nhận " +
                    Object.keys(run.pending ?? {}).length +
                    "/" +
                    run.order.length +
                    " câu · " +
                    (run.flags?.length ?? 0) +
                    " câu cắm cờ. Câu chưa xác nhận sẽ được tính là bỏ qua.",
                )
              : Object.keys(run.answers).length === run.order.length ||
                confirm("Kết thúc phiên? Các câu chưa làm được tính là bỏ qua.")
          )
            void act({ op: "finish", ...cursor });
        }}
        save={(entry) =>
          act({
            op: "journal",
            id,
            n: v.question.n,
            version: run.version,
            revision: study.revision,
            entry,
          })
        }
      />
    </>
  );
}
