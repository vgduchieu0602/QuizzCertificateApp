import { authenticate } from "../modules/auth/application/auth_usecase.ts";
import {
  getProfile,
  setPageSize,
  members,
} from "../modules/user/application/user_usecase.ts";
import {
  catalog,
  editCertificate,
  publish,
} from "../modules/certificate/application/certificate_usecase.ts";
import { play } from "../modules/practice/application/practice_usecase.ts";
import { writeEntry } from "../modules/practice/application/journal_usecase.ts";
import { recordAttempt } from "../modules/practice/application/attempt_usecase.ts";
import { showQuestion } from "../modules/question/application/question_usecase.ts";
import { setHighlight } from "../modules/highlight/application/highlight_usecase.ts";
import { setNote } from "../modules/note/application/note_usecase.ts";
import { setBookmark } from "../modules/bookmark/application/bookmark_usecase.ts";
import { emptyStudy, type Actor } from "../modules/domain.ts";
import type { Command, Reply } from "../contracts/commands.ts";
import { bindings } from "./bindings.ts";
export async function dispatch(
  token: string,
  c: Command,
): Promise<Reply | null> {
  const db = bindings();
  const identity = await authenticate(db.auth, token);
  if (!identity) return null;
  const actor = await getProfile(db.user, identity);
  return execute({ ...db, cert: db.forActor(actor.id) }, actor, c);
}
export async function execute(
  db: ReturnType<typeof bindings> & {
    cert: ReturnType<ReturnType<typeof bindings>["forActor"]>;
  },
  actor: Actor,
  c: Command,
): Promise<Reply> {
  switch (c.op) {
    case "members":
    case "member":
      return {
        members: await members(
          db.user,
          actor,
          c.op === "member" ? c.member : undefined,
        ),
      };
    case "list": {
      const [courses, studies, pageSize] = await Promise.all([
        catalog(db.cert, actor),
        db.practice.studies(actor.id),
        db.user.pageSize(),
      ]);
      return {
        actor,
        pageSize,
        courses: courses.map((b) => ({
          ...b,
          study: studies[b.id] ?? emptyStudy(),
        })),
      };
    }
    case "pageSize":
      await setPageSize(db.user, actor, c.pageSize);
      return {};
    case "admin":
      return {
        edition: await editCertificate(db.cert, actor, c.id),
      };
    case "publish":
      await publish(db.cert, actor, c.bank, c.version);
      return {};
    case "journal":
      return writeEntry(db.practice, db.cert, actor, c, (target, q) => {
        setHighlight(db.highlight, target, c.entry.strokes, q);
        setNote(db.note, target, c.entry.note, q);
        setBookmark(db.bookmark, target, c.entry.marked, q);
      });
    default:
      return play(
        db.practice,
        db.cert,
        { show: showQuestion.bind(null, db.question) },
        { record: recordAttempt.bind(null, db.attempt) },
        actor,
        c,
      );
  }
}
