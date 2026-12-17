import type { PracticeRepository } from "../ports/practice_repository.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Invalid, stale } from "../../shared/domain/error.ts";
import { type Study, emptyJournal } from "../../domain.ts";
export function practiceRepository(db: SupabaseClient): PracticeRepository {
  return {
    async studies(owner, id) {
      async function rows(table: string) {
        let read = db.from(table).select("*").eq("owner", owner);
        if (id) read = read.eq("course", id);
        const { data, error } = await read;
        if (error) throw error;
        return data;
      }
      const [sessions, journals] = await Promise.all([
        rows("study_summary"),
        rows("notebook_summary"),
      ]);
      const map: Record<string, Study> = Object.create(null);
      for (const r of sessions)
        map[r.course] = {
          revision: r.revision,
          last: r.last ?? {},
          runs: r.runs ?? [],
          entries: {},
        };
      for (const j of journals) {
        const s = map[j.course];
        if (!s || s.revision !== j.revision) throw new Invalid(stale);
        const entry = (n: number) => (s.entries[n] ??= emptyJournal());
        for (const [n, body] of Object.entries(j.notes ?? {}))
          entry(+n).note = String(body);
        for (const [n, strokes] of Object.entries(j.highlights ?? {}))
          entry(+n).strokes = strokes as (typeof s.entries)[number]["strokes"];
        for (const n of j.bookmarks ?? []) entry(n).marked = true;
      }
      if (sessions.length !== journals.length) throw new Invalid(stale);
      return map;
    },
    async save(owner, id, s, n) {
      const payload = n
        ? { revision: s.revision, entries: { [n]: s.entries[n] } }
        : { ...s, runs: s.runs.slice(0, 2), entries: {} };
      const { error } = await db.rpc(n ? "quiz_commit" : "quiz_save_runs", {
        uid: owner,
        cid: id,
        payload,
        ...(n ? { entry_id: n } : {}),
      });
      if (error?.code === "40001" || error?.code === "23505")
        throw new Invalid(stale);
      if (error) throw error;
    },
    async deleteHistory(owner, id, revision, runId) {
      const { error } = await db.rpc("quiz_delete_history", {
        uid: owner,
        cid: id,
        expected: revision,
        sid: runId,
      });
      if (error?.code === "40001") throw new Invalid(stale);
      if (error) throw error;
    },
  };
}
