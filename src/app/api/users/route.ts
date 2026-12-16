import { handle } from "../../../composition/http";
export function POST(req: Request) {
  return handle(req, ["members", "member"]);
}
