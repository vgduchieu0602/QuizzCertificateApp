# 08 · Bản đồ mã nguồn và kiểm thử

[Trang chính](../README.md) · [Dữ liệu và sao lưu](06-du-lieu.md)

## Theo dấu một thao tác

Học viên bấm Xác nhận. Giao diện gửi mã phiên, vị trí câu và các lựa chọn tới Next.js. Máy chủ kiểm tra danh tính, quyền, chủ phiên và phiên bản. Phần nghiệp vụ chấm theo bản đề gắn với phiên. Kết quả và tiến độ được lưu cùng nhau. Trong chế độ Sau khi nộp bài, máy chủ lưu lựa chọn chưa chấm và cờ bằng quiz_save_runs, chỉ chấm theo phiên bản gốc khi nộp. Sau khi nộp, học viên xem được cả lời giải cho câu bỏ qua. Adapter lưu hậu tố `:deferred` trong cột `mode` cho các phiên chấm cuối bài và đọc `continuous` cũ thành nhóm tất cả câu với chấm cuối bài. quiz_delete_history kiểm tra chủ sở hữu cùng số phiên bản dữ liệu, xóa phiên và tính lại tiến độ trong một giao dịch.

```text
src/app/                       URL trang và API của Next.js
src/features/                  Giao diện theo tính năng
src/components/ui/             Thành phần dùng chung
src/styles/                    Giao diện danh mục và thành phần
src/contracts/                 Kiểm tra JSON, lệnh và dữ liệu trả về
src/composition/http.ts        Đọc yêu cầu, kiểm tra lệnh
src/composition/container.ts   Xác thực và điều phối use case
src/composition/bindings.ts    Nối các port với adapter cụ thể
src/modules/                   Nghiệp vụ chia theo từng module
src/infrastructure/supabase/   Kết nối Supabase phía máy chủ và trình duyệt
scripts/                       Khởi động và đồng bộ
supabase/migrations/           Lược đồ PostgreSQL theo thứ tự
tests/                         Kiểm thử tự động
```

Các trang chính gồm `/login`, `/dashboard`, `/certificates/[certificateId]`, `/practice/[sessionId]`, `/practice/[sessionId]/result`, `/history`, `/notebook`, `/profile`, `/admin/certificates` và `/admin/users`. API tách thành certificates, practice, notebook, admin và users. Bộ đề gốc chỉ được đọc qua thao tác quản trị có quyền. API học viên loại đáp án, giải thích và từ khóa của câu chưa chấm khi phiên đang mở.

## Cấu trúc Hexagonal

Mỗi module quản lý một nhóm nghiệp vụ. Khi thêm thực thể, sao chép cấu trúc của [user](../src/modules/user) và thay tên tương ứng.

```text
src/modules/user/
  domain/user.ts
  ports/user_repository.ts
  application/user_usecase.ts
  adapters/user_repository.ts
```

| Lớp | Vai trò và phụ thuộc |
|---|---|
| domain | Dữ liệu và quy tắc nghiệp vụ. Chỉ phụ thuộc domain |
| ports | Các interface mô tả nhu cầu đọc và ghi. Dùng kiểu từ domain hoặc ports |
| application | Thực hiện tác vụ bằng domain và ports |
| adapters | Triển khai interface, làm việc với lưu trữ hoặc dữ liệu đang xử lý |
| composition | Nơi lắp ghép. Chỉ [bindings.ts](../src/composition/bindings.ts) được nhập trực tiếp adapter |

`src/modules/domain.ts` chỉ xuất lại domain. Các module gồm auth, user, certificate, question, practice, note, bookmark và highlight. Practice còn quản lý lượt trả lời. Khi lưu sổ tay, ba phần ghi chú, đánh dấu và tô sáng cùng cập nhật một bản làm việc. PracticeRepository gửi thay đổi tới hàm quiz_commit để ghi trong một giao dịch. Việc này tránh lưu một phần sổ tay khi xảy ra lỗi.

## Tôi muốn sửa ở đâu?

| Việc | Nơi bắt đầu |
|---|---|
| Màu sáng, tối, bố cục | src/app/globals.css và src/styles/dashboard.css |
| Thẻ chứng chỉ, tìm kiếm, bộ lọc | src/features/dashboard/dashboard.tsx |
| Thời điểm xem đáp án và nhóm câu hỏi | src/modules/practice/domain/practice_mode.ts và practice.ts |
| Màu từ khóa và nội dung sau chấm | src/modules/question/domain/question.ts và src/features/practice/practice.tsx |
| Định dạng JSON | src/contracts/document.ts, src/contracts/input.ts, data/schemas và data/templates |
| Lưu phiên bản, giữ id khi đảo thứ tự | src/modules/certificate/adapters/certificate_repository.ts |
| Tự đồng bộ cục bộ | scripts/dev.mjs và scripts/sync_data.ts |
| Bảng hoặc chính sách dữ liệu | Tạo migration mới theo thứ tự, giữ các migration đã chạy |

Không đưa khóa bí mật vào thành phần chạy trong trình duyệt. Các truy vấn dữ liệu học tập phía máy chủ phải dựa trên danh tính đã xác minh. Tài khoản dịch vụ có quyền cao nên cần kiểm tra quyền ở use case, kể cả khi nút trên giao diện đã bị ẩn.

## Kiểm tra trước khi giao bản mới

Trong PowerShell tại thư mục dự án, cài thư viện bằng `npm.cmd ci` trên bản sao mới. Chạy lần lượt các lệnh sau. Dừng và sửa lỗi trước khi triển khai.

```powershell
npm.cmd run data:validate
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run typecheck
```

- `npm.cmd run test:architecture` kiểm tra các import bằng TypeScript trong src, scripts và tests. Lint và build đều gọi bước này.
- `npm.cmd test` chạy kiểm tra kiến trúc, unit và integration. Bộ kiểm thử hiện đối chiếu dữ liệu gốc SAA-C03 gồm 387 câu và 1.558 phương án. Nếu thay bộ dữ liệu chuẩn, cập nhật kỳ vọng kiểm thử có chủ đích. Bài kiểm thử tích hợp dùng kho dữ liệu thay thế.
- Để thử trên Supabase thật **cục bộ**, mở Start-MVP, sau khi Ready nhấn Ctrl+C để tắt Next dev và đồng bộ, giữ Docker hoạt động. Dùng đúng `.env.local` cục bộ. Chạy `npm.cmd run test:sync` kiểm tra tệp ↔ Storage, đảo thứ tự và xung đột.
- Để kiểm tra trên Chrome, build bằng cấu hình cục bộ, chạy `npm.cmd run test:e2e`. Playwright tự mở máy chủ ở cổng 3133 nếu cần. Cần Chrome, dữ liệu SAA-C03 ban đầu và cổng 3133. Kịch bản tự tạo tài khoản, bộ đề thử, đổi tạm cỡ trang và dọn dữ liệu thử, trả cỡ trang về giá trị ban đầu khi kết thúc. Ảnh chụp lưu cục bộ trong .quizlab. Không chạy đồng bộ song song với thử nghiệm này.
- Kết thúc bằng Ctrl+C rồi Stop-MVP. Hai bài kiểm thử có ghi vào Supabase chỉ chấp nhận URL cục bộ.

Giao diện phân trang sau khi lọc, theo cỡ trang từ quiz_settings. Khi số lượng phiên học tăng nhiều, cần đo thời gian tải danh mục và kích thước phản hồi vì bản MVP hiện lấy lịch sử của người đang đăng nhập cùng danh sách khóa. Khi cần, tách API lịch sử theo trang và tải sổ tay theo chứng chỉ.
