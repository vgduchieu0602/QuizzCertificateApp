import { Workspace } from "../features/workspace";
import "./globals.css";
import "../styles/dashboard.css";
export const metadata = {
  title: "QuizLab · Ôn thi chứng chỉ",
  description: "Ngân hàng đề ôn thi nội bộ",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Workspace>{children}</Workspace>
      </body>
    </html>
  );
}
