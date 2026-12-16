"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="card">
      <h2>Không tải được trang</h2>
      <button onClick={reset}>Thử lại</button>
    </section>
  );
}
