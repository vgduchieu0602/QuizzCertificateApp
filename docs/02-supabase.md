# 02 · Chuẩn bị Supabase của công ty

[Trang chính](../README.md) · [Tiếp theo, đưa lên Vercel](07-vercel.md)

Bạn cần quyền quản lý một dự án Supabase **của công ty**. Các tài khoản Docker, mật khẩu và lịch sử trên máy cá nhân không tự chuyển sang đây.

## 1. Tạo dự án và bảng

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard), chọn tổ chức của công ty → **New project**. Chọn khu vực, đặt mật khẩu cơ sở dữ liệu và lưu vào nơi quản lý mật khẩu của công ty. Đợi dự án sẵn sàng.
2. Với **dự án trống**, vào **SQL Editor → New query**. Mở từng tệp dưới đây, sao chép toàn bộ nội dung và nhấn **Run**. Mỗi tệp chạy một lần, theo đúng thứ tự, dùng cửa sổ query mới cho từng tệp. Chỉ sang bước tiếp khi bước trước thành công.
   1. [00100 · Khởi tạo](../supabase/migrations/20261216000100_quizlab.sql)
   2. [00200 · Danh mục, Storage, quyền và lịch sử](../supabase/migrations/20261216000200_library.sql)
   3. [00300 · Kiểm tra phiên bản sổ tay](../supabase/migrations/20261216000300_notebook_revision.sql)
   4. [00400 · Làm một mạch, xóa lịch sử và phân trang](../supabase/migrations/20261216000400_practice_and_pagination.sql)
3. Mở **Table Editor** và tìm `memberships`, `certificates`, `practice_sessions`. Mở **Storage** và kiểm tra bucket `certificates` ở trạng thái riêng tư. Giữ nguyên chế độ này vì tệp chứa đáp án. Xem [quyền truy cập Storage](https://supabase.com/docs/guides/storage/buckets/fundamentals).

Nếu có sẵn dữ liệu từ phiên bản trước, **dừng trước khi chạy SQL** và đọc phần nâng cấp trong [06](06-du-lieu.md).

## 2. Tạo quản trị viên đầu tiên

1. Vào **Authentication → Users → Add user**. Tạo tài khoản bằng email công ty và mật khẩu riêng. Xác thực email. Chỉ xác nhận hộ nếu bạn đã kiểm tra đúng chủ tài khoản.
2. Trong **Table Editor → memberships → Insert row**, nhập email đó bằng chữ thường, đặt `active = true`, `admin = true` rồi Save. Có thể thay thao tác này bằng SQL dưới đây sau khi sửa email.

```sql
insert into public.memberships (email, active, admin)
values ('quantri@congty.example', true, true)
on conflict (email) do update set active = true, admin = true;
```

Auth kiểm tra danh tính. Memberships quyết định ai được vào QuizLab và ai được sửa đề. Đăng nhập thành công nhưng gặp thông báo chưa được cấp quyền thường do thiếu dòng này hoặc email không khớp.

## 3. Lấy thông tin kết nối

Trong dự án, dùng **Connect** để lấy Project URL, **Settings → API Keys** để lấy hai khóa. Giữ khóa bí mật trong môi trường máy chủ. Xem [hướng dẫn về khóa Supabase](https://supabase.com/docs/guides/api/api-keys).

| Tên biến | Giá trị |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Project URL dạng https://…supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Publishable key |
| SUPABASE_SECRET_KEY | Secret key của cùng dự án, chỉ cấp cho máy chủ |
| NEXT_PUBLIC_GOOGLE_LOGIN | false khi chưa cấu hình Google |

Không dùng mật khẩu database thay cho API key. Không đặt tiền tố NEXT_PUBLIC cho secret key. Điền các giá trị ở Vercel theo [07](07-vercel.md). Muốn thử Cloud trên máy, dùng một bản mã riêng, sao chép [mẫu](../.env.example) thành `.env.local`, điền bốn giá trị rồi chạy `npm.cmd ci`, `npm.cmd run dev` và mở [localhost:3000](http://localhost:3000). Không dùng Start-MVP cho Cloud.

## 4. Thêm nhân viên

- Dùng **email và mật khẩu** thì tạo và xác thực từng tài khoản trong Authentication. Trong QuizLab vào **Quản trị → Thành viên**, nhập email và bấm **Thêm học viên**. Nút này chỉ cấp quyền. Quản trị viên khác có thể đổi vai trò hoặc khóa người dùng. Khóa truy cập vẫn giữ lịch sử.
- Dùng **Google** thì cấu hình [Google trong Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). Lấy callback do Supabase hiển thị cho Google OAuth Client, điền Client ID và Secret trong nhà cung cấp Google của Supabase. Cấu hình Site URL và Redirect URLs cho tên miền QuizLab theo [07](07-vercel.md). Cấp quyền email Google trong Thành viên, bật NEXT_PUBLIC_GOOGLE_LOGIN=true rồi triển khai lại. Kiểm tra bằng một email đã cấp quyền và một email chưa cấp quyền.
- Màn hình đăng nhập sử dụng email làm tên đăng nhập. Không có ô đăng ký công khai hoặc tên tài khoản độc lập.
