# 07 · Đưa QuizLab lên Vercel

[Trang chính](../README.md) · [Chuẩn bị Supabase](02-supabase.md)

## Trước khi công bố đường dẫn

1. Hoàn tất [02](02-supabase.md) trên dự án Cloud của công ty. Cần URL, hai API key và một tài khoản quản trị đã có quyền. Địa chỉ 127.0.0.1 chỉ hoạt động cho bản cục bộ.
2. Đưa mã nguồn vào kho Git **riêng tư** do công ty kiểm soát. Có thể dùng GitHub Desktop để thêm thư mục dự án, khởi tạo kho nếu được hỏi và chọn **Keep this code private** khi publish. Kiểm tra danh sách file trước khi gửi. Không đưa `.env.local`, `.quizlab`, `node_modules`, `.next`, bản sao SQL hoặc mật khẩu vào kho. Giữ các tệp migration trong supabase/migrations. Chỉ đưa đề nội bộ vào kho khi mọi người có quyền đọc kho được phép xem cả đáp án. Có thể giữ đề ngoài kho và nhập từ máy quản trị.
3. Vào [Vercel](https://vercel.com/new), chọn đúng nhóm công ty → **Add New → Project** → Import kho. Chọn thư mục chứa package.json. Chọn Next.js, Node.js 24, giữ các lệnh mặc định và dùng `npm run build` làm lệnh build. Giữ cả thư mục tests vì build cần kiểm tra quy tắc kiến trúc.
4. Tại **Environment Variables**, thêm bốn biến dưới đây cho Production. Lấy giá trị theo [02](02-supabase.md). Nếu cần Preview, dùng một dự án Supabase thử riêng để tránh ghi vào đề chính. Xem [hướng dẫn biến môi trường Vercel](https://vercel.com/docs/environment-variables).

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://ma-du-an.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=thay-bang-publishable-key
SUPABASE_SECRET_KEY=thay-bang-secret-key
NEXT_PUBLIC_GOOGLE_LOGIN=false
```

5. Bấm **Deploy**. Khi trạng thái Ready, sao chép địa chỉ HTTPS chính thức. Trong Supabase → **Authentication → URL Configuration**, đặt **Site URL** bằng địa chỉ này và thêm địa chỉ gốc tương ứng vào **Redirect URLs**. Khi đổi tên miền, cập nhật cả hai chỗ. Nếu dùng Google, hoàn tất cấu hình nhà cung cấp rồi đổi biến Google thành true và Redeploy.
6. Vào website bằng tài khoản admin. Chọn **Quản trị → Nhập JSON** và đưa lên bản SAA-C03 muốn sử dụng. [Xem từng bước](04-quan-tri.md). Vercel chạy ứng dụng, còn đề và tiến độ được lưu ở Supabase.

## Kiểm tra trước khi mời người dùng

- [ ] Tài khoản admin vào được Quản trị. Học viên không thấy nút đó. Email chưa được cấp quyền bị từ chối.
- [ ] Sau đăng nhập hiện Dashboard, chỉ thấy khóa có câu hỏi và đã phát hành. Chọn khóa mới thấy hai thời điểm xem đáp án và sáu nhóm câu hỏi.
- [ ] Làm một câu, đánh dấu và ghi chú. Tải lại, đăng xuất và đăng nhập lại vẫn còn. Tài khoản thứ hai không thấy ghi chú của tài khoản đầu.
- [ ] Thử thay lời giải trên bộ nháp riêng. Xác nhận phiên mới dùng bản mới, phiên cũ giữ bản cũ.
- [ ] Kiểm tra cả máy tính và điện thoại của công ty, thử Google nếu có bật.

## Bảo trì

Khi chỉ thay nội dung đề, dùng trang Quản trị. Khi thay mã nguồn, chạy kiểm thử theo [08](08-kien-truc.md), triển khai bản mới rồi kiểm tra lại. Khi thay biến môi trường phải tạo deployment mới. Nếu build lỗi, xem Build Logs. Nếu đã đăng nhập mà không thấy đề, kiểm tra đúng Project URL, trạng thái phát hành và số câu. Đưa ứng dụng về deployment cũ không tự quay lại dữ liệu cũ trong Supabase.
