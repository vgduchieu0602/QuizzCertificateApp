import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "./workspace";

export function usePagination<T>(items: T[], filter = "", focus = 0) {
  const { pageSize } = useWorkspace();
  const key = JSON.stringify([filter, pageSize]);
  const first = Math.floor(Math.max(0, focus) / pageSize);
  const [cursor, setCursor] = useState({ key, page: first });
  const count = Math.ceil(items.length / pageSize);
  const page = Math.max(
    0,
    Math.min(cursor.key === key ? cursor.page : first, count - 1),
  );
  if (cursor.key !== key || cursor.page !== page) setCursor({ key, page });
  const offset = page * pageSize;
  const change = (target: number, control: HTMLElement) => {
    setCursor({ key, page: target });
    const list = control.closest("[data-paged]");
    if (list && list.getBoundingClientRect().top < 0)
      list.scrollIntoView({ block: "start" });
  };
  const controls = count > 1 && (
    <div role="group" aria-label="Phân trang" className="line pagination">
      <button
        type="button"
        aria-label="Trang trước"
        disabled={!page}
        onClick={(e) => change(page - 1, e.currentTarget)}
      >
        <ChevronLeft />
      </button>
      <select
        aria-label="Chọn trang"
        value={page}
        onChange={(e) => change(Number(e.currentTarget.value), e.currentTarget)}
      >
        {Array.from({ length: count }, (_, i) => (
          <option key={i} value={i}>
            Trang {i + 1}/{count} · {i * pageSize + 1}–
            {Math.min((i + 1) * pageSize, items.length)}
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label="Trang sau"
        disabled={page + 1 === count}
        onClick={(e) => change(page + 1, e.currentTarget)}
      >
        <ChevronRight />
      </button>
    </div>
  );
  return { rows: items.slice(offset, offset + pageSize), controls };
}
