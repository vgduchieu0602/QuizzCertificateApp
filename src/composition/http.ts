import { dispatch } from "./container";
import { command } from "../contracts/input";
import { Invalid } from "../modules/domain";
export async function handle(req: Request, ops: string[]) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw) > 4000000)
      return reply({ error: "Tệp vượt 4 MB." }, 413);
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      return reply({ error: "JSON sai cú pháp." }, 400);
    }
    const parsed = command.safeParse(input);
    if (!parsed.success)
      return reply(
        {
          error:
            "Không hợp lệ · " +
            parsed.error.issues[0].path.join(".") +
            " " +
            parsed.error.issues[0].message,
        },
        400,
      );
    if (!ops.includes(parsed.data.op))
      return reply({ error: "Sai thao tác." }, 400);
    const result = await dispatch(
      req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "",
      parsed.data,
    );
    return result
      ? reply(result)
      : reply({ error: "Vui lòng đăng nhập lại." }, 401);
  } catch (error) {
    if (error instanceof Invalid) return reply({ error: error.message }, 400);
    console.error(
      "Quiz API failure",
      (error as { code?: string }).code ?? "unknown",
    );
    return reply(
      {
        error:
          "Không lưu được dữ liệu. Hãy thử lại hoặc kiểm tra cấu hình máy chủ.",
      },
      500,
    );
  }
}
