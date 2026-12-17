import { handle } from "../../../composition/http";
export function POST(req: Request) {
  return handle(req, ["admin", "publish", "pageSize"]);
}
