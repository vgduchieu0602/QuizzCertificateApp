import { handle } from "../../../composition/http";
export function POST(req: Request) {
  return handle(req, [
    "start",
    "move",
    "show",
    "answer",
    "finish",
    "flag",
    "deleteHistory",
  ]);
}
