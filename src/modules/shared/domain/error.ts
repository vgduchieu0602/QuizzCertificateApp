export class Invalid extends Error {}
export function requireThat(valid: unknown, message: string): asserts valid {
  if (!valid) throw new Invalid(message);
}
export const stale = "Dữ liệu đã thay đổi. Hãy tải lại trang.";
