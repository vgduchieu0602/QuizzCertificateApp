import type {
  Actor,
  Bank,
  Edition,
  Course,
  Study,
  VisibleQuestion,
  Settings,
  Journal,
  Member,
} from "../modules/domain.ts";
type Write = { id: string; revision: number };
type Cursor = { id: string; runId: string; index: number };
export type Command =
  | { op: "members" }
  | { op: "member"; member: Member }
  | { op: "list" }
  | { op: "admin"; id: string }
  | { op: "pageSize"; pageSize: number }
  | { op: "publish"; bank: Bank; version: number }
  | ({ op: "start"; settings: Settings } & Write)
  | ({ op: "show" } & Cursor)
  | ({ op: "move" | "finish" | "flag" } & Cursor & Write)
  | ({ op: "deleteHistory"; runId: string | null } & Write)
  | ({ op: "answer"; sel: string[] } & Cursor & Write)
  | ({ op: "journal"; n: number; version: number; entry: Journal } & Write);

export type Reply = {
  pageSize?: number;
  actor?: Actor;
  members?: Member[];
  courses?: Course[];
  edition?: Edition;
  study?: Study;
  question?: VisibleQuestion;
};
