# 06 · Nơi lưu, đồng bộ và khôi phục

[Trang chính](../README.md) · [Sửa JSON](05-json.md)

## Học viên đang xem bản nào?

1. **Quản trị → chọn chứng chỉ** cho biết số phiên bản hiện tại. Mỗi lần lưu thành công, ứng dụng ghi tệp mới vào bucket riêng `certificates` trong Supabase Storage, chẳng hạn `SAAC03/versions/v003-<mã riêng>.json`.
2. PostgreSQL lưu tên, vai trò, nhà cung cấp, các mã câu và phiên bản đang dùng trong `certificates`. Bảng `certificate_versions` nối phiên bản với đường dẫn tệp. `audit_logs` ghi việc phát hành. Không sửa trực tiếp tệp trong bucket vì hệ thống kiểm tra mã băm nội dung.
3. Khi học viên bắt đầu, hệ thống ghi lại số phiên bản của bộ đề trong `practice_sessions`. Phiên đang học và phiên xem lại tiếp tục đọc bản ban đầu. Để kiểm tra thay đổi, hãy **bắt đầu phiên mới**, không chọn Tiếp tục. Nếu sửa một câu trên máy trong lúc xem trang Quản trị, tải lại trang trước khi sửa tiếp.
4. Supabase Auth giữ tài khoản. `memberships` giữ quyền, `question_progress` giữ kết quả gần nhất, `attempts` giữ lựa chọn từng lần, `notes`, `bookmarks`, `highlights` giữ sổ tay theo từng người và chứng chỉ. Xuất đề không xuất những dữ liệu này.

## Làm việc trên máy có Docker

Start-MVP chạy đồng bộ lúc khởi động và kiểm tra lại khoảng 2,5 giây một lần trong quá trình chạy. Dashboard tự tải lại danh mục khoảng 8 giây một lần khi đang mở. Không có đồng bộ nền này trong bản chạy bằng npm start.

- Sửa [SAAC03.json](../data/certificates/SAAC03.json) hoặc chép một tệp đúng định dạng vào `data/certificates`. Sau khi lưu, kiểm tra cửa sổ lệnh có dòng tên tệp → Storage. Khi thêm bộ mới, bắt đầu với `isPublished: false` nếu chưa sẵn sàng cho học viên.
- Nếu tạo hay sửa ở Quản trị, đợi dòng Storage → tên tệp rồi mở lại tệp. Nếu trình soạn thảo hỏi có tải lại bản vừa thay đổi, lưu riêng phần đang viết trước.
- Xóa file trên máy không xóa khóa trên máy chủ. Đồng bộ sẽ tải lại các khóa còn thiếu. Với bộ ACE cũ, đồng bộ giữ bản lưu trên máy chủ và bỏ qua việc tải lại `ace.json` khi đã có `SAAC03.json`.
- Khi một file JSON sai hoặc có xung đột, Start-MVP báo đường dẫn và lý do, bỏ qua file đó và tiếp tục đồng bộ các file khác. Phiên bản đã lưu trong Supabase vẫn dùng được. Sửa file rồi lưu để đồng bộ tự thử lại. `npm.cmd run data:validate -- CLFC02` kiểm tra riêng định dạng và tên file. Giữ `.quizlab/sync-…` vì tệp này ghi dấu lần đồng bộ gần nhất cho từng môi trường.

## Hai nơi cùng sửa

Khi có báo xung đột, bấm Ctrl+C dừng Next.js và đồng bộ, **giữ Docker chạy**. Sao chép file đang sửa ra thư mục khác. Muốn lấy bản trên máy chủ về, chạy lệnh dưới ở PowerShell trong thư mục dự án. Lệnh này ghi đè bản trên máy, nên cần sao lưu trước.

```powershell
npm.cmd run data:pull -- SAAC03 --confirm
```

So sánh bản vừa tải với bản sao. Gộp các thay đổi muốn giữ vào SAAC03.json, kiểm tra rồi mở Start-MVP lại. Nếu đã đối chiếu và muốn thay toàn bộ phiên bản máy chủ bằng file hiện tại, dùng hai lệnh sau thay cho việc tải về.

```powershell
npm.cmd run data:validate
npm.cmd run data:push -- SAAC03 --confirm
```

Có thể thay SAAC03 bằng mã chứng chỉ khác. `npm.cmd run data:sync` chạy một lượt đồng bộ cục bộ. Nếu file hỏng cú pháp, chuyển file hỏng ra chỗ khác trước khi pull.

## Khi dùng Cloud

Cách dễ nhất là **Xuất bộ đề → sửa → Nhập JSON → xem trước → xác nhận**. Mỗi lần nhập sẽ thay toàn bộ nội dung đang dùng. Xem lại số phiên bản trước khi xác nhận nếu có nhiều quản trị viên.

Với người bảo trì dùng dòng lệnh, dùng thư mục riêng và cấu hình Cloud trong `.env.local`. Đảm bảo terminal không có biến Supabase khác ghi đè. Kiểm tra Project URL đúng dự án, giữ bản sao rồi chọn lệnh phù hợp. Hai cờ xác nhận không tự đổi địa chỉ kết nối.

| Mục đích | Lệnh |
|---|---|
| Lấy bản Cloud về, có thể ghi đè file cục bộ | `npm.cmd run data:pull -- SAAC03 --cloud --confirm` |
| Tạo bản mới trên Cloud từ file cục bộ | `npm.cmd run data:push -- SAAC03 --cloud --confirm` |

## Sao lưu, nâng cấp, xử lý sự cố

- Nếu Cloud đã có 00300, áp dụng [00400](../supabase/migrations/20261216000400_practice_and_pagination.sql) trước khi triển khai mã mới. Migration này bổ sung cờ và lựa chọn chờ chấm trong `practice_sessions`, bảng `quiz_settings` và các hàm lưu bài, xóa lịch sử.
- Trước khi sửa hàng loạt, xuất từng bộ và lưu ngoài thư mục đồng bộ, kèm ngày và số phiên bản.
- Để phục hồi toàn hệ thống cần sao lưu cơ sở dữ liệu gồm cả thông tin người dùng theo quy trình của công ty **và** sao chép riêng tệp của Storage, giữ nguyên đường dẫn. Thử phục hồi ở môi trường riêng trước, kiểm tra mở được một phiên cũ. Xem [phạm vi sao lưu cơ sở dữ liệu Supabase](https://supabase.com/docs/guides/platform/backups).
- Nếu trước đây đã chạy bản có `quiz_members`, `quiz_editions`, `quiz_studies` trên Cloud, sao lưu, dừng ghi bản cũ và kiểm tra đúng lược đồ. Chỉ chạy các tệp còn thiếu trong [02](02-supabase.md), theo thứ tự 00200, 00300 rồi 00400. Trước khi tạo đề mới, chạy `npm.cmd run data:migrate -- --cloud --confirm` từ thư mục đã cấu hình đúng Cloud để chuyển các bản đề cũ sang Storage. So sánh số câu, lịch sử, ghi chú và các phiên bản trước khi mở cho công ty. Không chạy lại SQL đã áp dụng hoặc tự xóa bảng cũ.
- Máy phát triển được nâng cấp bằng Start-MVP. Riêng lần chuyển đổi trên máy dự án này đã giữ bản sao mã nguồn và dữ liệu cũ ở `.quizlab/pre-v2.zip` và `.quizlab/pre-v2.sql`. Bảo vệ chúng như dữ liệu nội bộ. Đây không phải bản sao lưu đầy đủ Supabase Cloud.
